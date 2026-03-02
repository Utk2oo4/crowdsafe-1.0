"""
recommender.py — Layer 3 Tool
Rule-based crowd safety recommendation engine.
Architecture SOP: architecture/05-recommendations.md
"""
import uuid
import networkx as nx
from typing import Any


# Thresholds from gemini.md §2.5 — INVARIANT
RED_DENSITY_THRESHOLD   = 5.0   # people/m² → critical, triggers add_exit
YELLOW_DENSITY_THRESHOLD = 4.0  # people/m² → warning, triggers widen_path
NARROW_PATH_THRESHOLD_M  = 2.0  # meters below which a path is flagged


def generate_recommendations(
    peak_densities: list[dict],
    G: nx.DiGraph,
    zone_areas: dict[str, float],
) -> list[dict]:
    """
    Generate rule-based safety recommendations from peak density data.

    Rules (per architecture/05-recommendations.md):
    1. Zone density >5 AND no adjacent exit → "Add secondary exit"
    2. Edge width <2m AND edge zone density >4 → "Widen corridor"
    3. Only entry node present (single entry) → "Add secondary entry"

    Returns list of Recommendation dicts (matching gemini.md §2.4 schema).
    """
    recommendations = []
    peak_map = {p["zone_id"]: p["peak_density"] for p in peak_densities}

    # Build set of exit zone IDs
    exit_nodes = {n for n, d in G.nodes(data=True) if d.get("type") == "exit"}
    entry_nodes = {n for n, d in G.nodes(data=True) if d.get("type") == "entry"}

    # Rule 1: High density zones with no adjacent exit
    for zone_id, peak in peak_map.items():
        if peak > RED_DENSITY_THRESHOLD:
            neighbors = set(G.successors(zone_id)) | set(G.predecessors(zone_id))
            has_exit_neighbor = bool(neighbors & exit_nodes)
            if not has_exit_neighbor and G.has_node(zone_id):
                coords = G.nodes[zone_id].get("coordinates", {"x": 0, "y": 0})
                impact = _estimate_impact(peak, RED_DENSITY_THRESHOLD, "add_exit")
                recommendations.append({
                    "id": f"rec_{uuid.uuid4().hex[:6]}",
                    "type": "add_exit",
                    "description": (
                        f"Add secondary exit near '{G.nodes[zone_id].get('label', zone_id)}' "
                        f"at coordinates ({coords.get('x', 0):.0f}, {coords.get('y', 0):.0f}) "
                        f"— reduces risk by {impact}%"
                    ),
                    "coordinates": coords,
                    "impact_reduction_pct": impact,
                })

    # Rule 2: Narrow edges with high surrounding density
    for u, v, edge_data in G.edges(data=True):
        width = edge_data.get("width_m", 3.0)
        avg_density = (peak_map.get(u, 0) + peak_map.get(v, 0)) / 2
        if width < NARROW_PATH_THRESHOLD_M and avg_density > YELLOW_DENSITY_THRESHOLD:
            new_width = width * 2
            coords = G.nodes[u].get("coordinates", {"x": 0, "y": 0})
            impact = _estimate_impact(avg_density, YELLOW_DENSITY_THRESHOLD, "widen_path")
            recommendations.append({
                "id": f"rec_{uuid.uuid4().hex[:6]}",
                "type": "widen_path",
                "description": (
                    f"Widen corridor between '{G.nodes[u].get('label', u)}' and "
                    f"'{G.nodes[v].get('label', v)}' from {width:.1f}m to {new_width:.1f}m "
                    f"— cuts congestion by {impact}%"
                ),
                "coordinates": coords,
                "impact_reduction_pct": impact,
            })

    # Rule 3: Only one entry node
    if len(entry_nodes) == 1:
        entry_id = list(entry_nodes)[0]
        entry_peak = peak_map.get(entry_id, 0)
        if entry_peak > YELLOW_DENSITY_THRESHOLD:
            coords = G.nodes[entry_id].get("coordinates", {"x": 0, "y": 0}) if G.has_node(entry_id) else {}
            recommendations.append({
                "id": f"rec_{uuid.uuid4().hex[:6]}",
                "type": "add_entry",
                "description": (
                    "Add a secondary entry gate to distribute inflow — "
                    "estimated 20% reduction in entry queue density"
                ),
                "coordinates": coords,
                "impact_reduction_pct": 20,
            })

    # Deduplicate by type+zone
    seen = set()
    unique_recs = []
    for r in recommendations:
        key = (r["type"], r["description"][:40])
        if key not in seen:
            seen.add(key)
            unique_recs.append(r)

    return unique_recs


def _estimate_impact(current_density: float, threshold: float, rec_type: str) -> int:
    """
    Estimate risk reduction % based on how far density exceeds threshold.
    Higher overage → higher impact from the fix.
    """
    overage_ratio = min((current_density - threshold) / threshold, 1.5)
    base = {"add_exit": 35, "widen_path": 22, "add_entry": 20}.get(rec_type, 15)
    impact = int(base + overage_ratio * 20)
    return min(impact, 65)  # cap at 65% — avoid overclaiming
