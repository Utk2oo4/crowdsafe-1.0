"""
POST /simulate + WS /ws/simulate — Run Mesa crowd simulation.
Architecture SOP: architecture/03-agent-simulation.md + architecture/04-visualization.md
"""
import json
import uuid
from pathlib import Path

from fastapi import APIRouter, HTTPException, WebSocket, WebSocketDisconnect

from backend.models.venue import SimConfig, SimulationResult, TimestepData, PeakDensity, Recommendation
from tools.graph_builder import load_graph
from tools.agent_model import CrowdModel
from tools.density_calculator import compute_all_timesteps, extract_peak_densities
from tools.recommender import generate_recommendations

router = APIRouter()
TMP_DIR = Path(__file__).parent.parent.parent / ".tmp"


def _run_simulation(config: SimConfig):
    """Core simulation logic shared by REST and WebSocket endpoints."""
    try:
        G = load_graph(config.graph_id)
    except FileNotFoundError:
        raise HTTPException(
            status_code=404,
            detail=f"Graph '{config.graph_id}' not found. Run POST /venue first.",
        )

    # Build zone area lookup
    zone_areas = {n: max(G.nodes[n].get("area_m2", 25.0), 1.0) for n in G.nodes}

    # Run Mesa simulation
    model = CrowdModel(
        G=G,
        crowd_size=config.crowd_size,
        timesteps=config.timesteps,
        agent_speed=config.agent_params.speed,
    )
    raw_snapshots = model.run()

    # Convert to density data
    timestep_data = compute_all_timesteps(raw_snapshots, zone_areas)
    peak_densities = extract_peak_densities(timestep_data)

    # Generate recommendations
    recommendations = generate_recommendations(peak_densities, G, zone_areas)

    return timestep_data, peak_densities, recommendations


@router.post("", response_model=SimulationResult)
async def run_simulation(config: SimConfig):
    """
    Synchronous simulation endpoint.
    Returns full simulation result including heatmap data and recommendations.
    """
    timestep_data, peak_densities, recommendations = _run_simulation(config)
    sim_id = str(uuid.uuid4())

    return SimulationResult(
        simulation_id=sim_id,
        graph_id=config.graph_id,
        timestep_data=[TimestepData(**ts) for ts in timestep_data],
        peak_densities=[PeakDensity(**p) for p in peak_densities],
        recommendations=[Recommendation(**r) for r in recommendations],
        status="complete",
    )


@router.websocket("/ws/{graph_id}")
async def simulate_websocket(
    websocket: WebSocket,
    graph_id: str,
    crowd_size: int = 1000,
    timesteps: int = 50,
):
    """
    WebSocket endpoint — streams per-timestep density data for live heatmap animation.
    Client connects, receives one JSON message per timestep, then final "complete" message.
    """
    await websocket.accept()
    try:
        try:
            G = load_graph(graph_id)
        except FileNotFoundError:
            await websocket.send_json({"error": f"Graph {graph_id} not found"})
            await websocket.close()
            return

        zone_areas = {n: max(G.nodes[n].get("area_m2", 25.0), 1.0) for n in G.nodes}
        model = CrowdModel(G=G, crowd_size=crowd_size, timesteps=timesteps)

        # Stream each timestep
        for t in range(timesteps):
            model.step()
            zone_counts = {node: len(pop) for node, pop in model.zone_population.items()}

            zone_densities = []
            for node_id, count in zone_counts.items():
                area = zone_areas.get(node_id, 25.0)
                density = count / area
                risk = "green" if density < 2.0 else ("yellow" if density <= 5.0 else "red")
                zone_densities.append({
                    "zone_id": node_id,
                    "density_per_m2": round(density, 3),
                    "risk_level": risk,
                    "agent_count": count,
                })

            await websocket.send_json({"t": t, "zone_densities": zone_densities})

        # Final message with recommendations
        all_snapshots = model.snapshots
        from tools.density_calculator import compute_all_timesteps, extract_peak_densities
        ts_data = compute_all_timesteps(all_snapshots, zone_areas)
        peaks = extract_peak_densities(ts_data)
        recs = generate_recommendations(peaks, G, zone_areas)

        await websocket.send_json({
            "status": "complete",
            "peak_densities": peaks,
            "recommendations": recs,
        })

    except WebSocketDisconnect:
        pass  # Client disconnected gracefully
