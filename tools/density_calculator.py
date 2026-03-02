"""
density_calculator.py — Layer 3 Tool
Computes per-zone density and risk levels from simulation snapshots.
Architecture SOP: architecture/03-agent-simulation.md + 04-visualization.md
"""
from typing import Any

# Risk thresholds — from gemini.md §2.5 (INVARIANT — do not change without updating gemini.md)
THRESHOLD_GREEN_TO_YELLOW = 2.0   # people/m²
THRESHOLD_YELLOW_TO_RED   = 5.0   # people/m²


def assign_risk_level(density: float) -> str:
    """Return risk level string per gemini.md §2.5 thresholds."""
    if density < THRESHOLD_GREEN_TO_YELLOW:
        return "green"
    elif density <= THRESHOLD_YELLOW_TO_RED:
        return "yellow"
    else:
        return "red"


def compute_zone_densities(
    zone_counts: dict[str, int],
    zone_areas: dict[str, float],
) -> list[dict]:
    """
    Args:
        zone_counts: {zone_id: agent_count}
        zone_areas:  {zone_id: area_m2}
    Returns:
        List of ZoneDensity dicts: {zone_id, density_per_m2, risk_level, agent_count}
    """
    results = []
    for zone_id, count in zone_counts.items():
        area = max(zone_areas.get(zone_id, 25.0), 1.0)
        density = count / area
        results.append({
            "zone_id": zone_id,
            "density_per_m2": round(density, 3),
            "risk_level": assign_risk_level(density),
            "agent_count": count,
        })
    return results


def compute_all_timesteps(
    snapshots: list[dict],  # [{t, zone_counts}]
    zone_areas: dict[str, float],
) -> list[dict]:
    """
    Convert raw simulation snapshots into timestep_data list.
    Each entry: {t, zone_densities: [...]}
    """
    return [
        {
            "t": snap["t"],
            "zone_densities": compute_zone_densities(snap["zone_counts"], zone_areas),
        }
        for snap in snapshots
    ]


def extract_peak_densities(timestep_data: list[dict]) -> list[dict]:
    """
    Find peak density per zone across all timesteps.
    Returns [{zone_id, peak_density, at_timestep}]
    """
    peaks: dict[str, dict] = {}
    for step in timestep_data:
        for zd in step["zone_densities"]:
            zid = zd["zone_id"]
            if zid not in peaks or zd["density_per_m2"] > peaks[zid]["peak_density"]:
                peaks[zid] = {
                    "zone_id": zid,
                    "peak_density": zd["density_per_m2"],
                    "at_timestep": step["t"],
                }
    return list(peaks.values())
