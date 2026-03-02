"""
POST /venue — Parse venue payload, build graph, detect bottlenecks.
Architecture SOP: architecture/01-venue-input.md + architecture/02-graph-construction.md
"""
from fastapi import APIRouter, HTTPException
from backend.models.venue import VenuePayload, GraphResponse, BottleneckModel
from tools.graph_builder import build_graph

router = APIRouter()


@router.post("", response_model=GraphResponse)
async def create_venue(payload: VenuePayload):
    """
    Convert a venue layout (zones + paths) into a NetworkX graph.
    Returns graph data + initial bottlenecks detected before simulation.
    """
    if not payload.zones:
        raise HTTPException(status_code=422, detail="At least one zone is required.")

    has_exit = any(z.type == "exit" for z in payload.zones)
    has_entry = any(z.type == "entry" for z in payload.zones)

    if not has_exit:
        raise HTTPException(status_code=422, detail="At least one exit zone must be defined.")
    if not has_entry:
        raise HTTPException(status_code=422, detail="At least one entry zone must be defined.")

    venue_dict = payload.model_dump()
    graph_data = build_graph(venue_dict)

    return GraphResponse(
        graph_id=graph_data["graph_id"],
        nodes=graph_data["nodes"],
        edges=graph_data["edges"],
        bottlenecks=[
            BottleneckModel(
                zone_id=b["zone_id"],
                reason=b["reason"],
                severity=b["severity"],
            )
            for b in graph_data.get("bottlenecks", [])
        ],
    )
