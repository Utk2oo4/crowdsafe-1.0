"""
graph_builder.py — Layer 3 Tool
Converts VenuePayload JSON into a NetworkX DiGraph.
Architecture SOP: architecture/02-graph-construction.md
"""
import json
import uuid
from pathlib import Path
from typing import Any

import networkx as nx

FLOW_FACTOR = 1.2  # persons/sec/meter (standard pedestrian flow)
NARROW_THRESHOLD_M = 2.0  # edges narrower than this are flagged
TMP_DIR = Path(__file__).parent.parent / ".tmp"


def build_graph(venue: dict) -> dict:
    """
    Build a NetworkX DiGraph from a VenuePayload dict.
    Returns: dict with graph_id, nodes, edges, bottlenecks
    """
    G = nx.DiGraph()
    graph_id = str(uuid.uuid4())

    zones = venue.get("zones", [])
    paths = venue.get("paths", [])

    # Add nodes
    for zone in zones:
        area = max(zone.get("area_m2", 25.0), 1.0)  # floor at 1.0 to avoid div/0
        G.add_node(
            zone["id"],
            label=zone.get("label", "Zone"),
            type=zone.get("type", "zone"),
            area_m2=area,
            capacity=zone.get("capacity", 100),
            coordinates=zone.get("coordinates", {"x": 0, "y": 0}),
        )

    # Add edges
    for path in paths:
        from_z = path.get("from_zone")
        to_z = path.get("to_zone")
        if not G.has_node(from_z) or not G.has_node(to_z):
            _log_warning(graph_id, f"Path {path.get('id')} references unknown zone — skipped")
            continue
        width = max(path.get("width_m", 3.0), 0.1)
        flow_cap = width * FLOW_FACTOR
        G.add_edge(
            from_z,
            to_z,
            path_id=path.get("id"),
            width_m=width,
            length_m=path.get("length_m", 10.0),
            flow_capacity=flow_cap,
        )

    bottlenecks = _detect_bottlenecks(G)
    graph_data = _serialize_graph(G, graph_id, bottlenecks)

    # Persist to .tmp for simulation pickup
    TMP_DIR.mkdir(parents=True, exist_ok=True)
    tmp_path = TMP_DIR / f"graph_{graph_id}.json"
    with open(tmp_path, "w") as f:
        json.dump(graph_data, f, indent=2)

    return graph_data


def load_graph(graph_id: str) -> nx.DiGraph:
    """Reload a persisted graph from .tmp."""
    tmp_path = TMP_DIR / f"graph_{graph_id}.json"
    with open(tmp_path) as f:
        data = json.load(f)

    G = nx.DiGraph()
    for n in data["nodes"]:
        G.add_node(n["id"], **{k: v for k, v in n.items() if k != "id"})
    for e in data["edges"]:
        G.add_edge(e["from"], e["to"], **{k: v for k, v in e.items() if k not in ("from", "to")})
    return G


def _detect_bottlenecks(G: nx.DiGraph) -> list[dict]:
    bottlenecks = []
    exit_nodes = [n for n, d in G.nodes(data=True) if d.get("type") == "exit"]

    for node_id in exit_nodes:
        if G.in_degree(node_id) <= 1:
            bottlenecks.append({
                "zone_id": node_id,
                "reason": "single_exit_entry",
                "severity": "high",
            })

    for u, v, data in G.edges(data=True):
        if data.get("width_m", 999) < NARROW_THRESHOLD_M:
            bottlenecks.append({
                "zone_id": f"{u}->{v}",
                "reason": f"narrow_corridor_{data['width_m']}m",
                "severity": "medium",
            })

    return bottlenecks


def _serialize_graph(G: nx.DiGraph, graph_id: str, bottlenecks: list) -> dict:
    return {
        "graph_id": graph_id,
        "nodes": [
            {"id": n, **G.nodes[n]} for n in G.nodes
        ],
        "edges": [
            {"from": u, "to": v, **G.edges[u, v]} for u, v in G.edges
        ],
        "bottlenecks": bottlenecks,
    }


def _log_warning(graph_id: str, msg: str) -> None:
    TMP_DIR.mkdir(parents=True, exist_ok=True)
    with open(TMP_DIR / "graph_warnings.log", "a") as f:
        f.write(f"[{graph_id}] {msg}\n")
