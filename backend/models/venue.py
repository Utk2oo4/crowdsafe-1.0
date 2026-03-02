from pydantic import BaseModel, Field
from typing import List, Optional, Literal
from uuid import uuid4


class ZoneModel(BaseModel):
    id: str = Field(default_factory=lambda: f"zone_{uuid4().hex[:8]}")
    label: str
    type: Literal["entry", "exit", "zone", "path"]
    coordinates: dict  # {"x": float, "y": float}
    area_m2: float = Field(default=25.0, gt=0)
    capacity: int = Field(default=100, gt=0)


class PathModel(BaseModel):
    id: str = Field(default_factory=lambda: f"path_{uuid4().hex[:8]}")
    from_zone: str
    to_zone: str
    width_m: float = Field(default=3.0, gt=0)
    length_m: float = Field(default=10.0, gt=0)


class VenuePayload(BaseModel):
    venue_name: str = "Unnamed Venue"
    floorplan_image: Optional[str] = None  # base64 PNG string
    zones: List[ZoneModel]
    paths: List[PathModel]


class AgentParams(BaseModel):
    speed: float = Field(default=1.4, description="m/s — average walking speed")
    avoidance_radius: float = Field(default=0.8, description="meters")


class SimConfig(BaseModel):
    graph_id: str
    crowd_size: int = Field(default=1000, gt=0)
    inflow_rate: int = Field(default=5000, description="persons/hour")
    timesteps: int = Field(default=50, gt=0)
    agent_params: AgentParams = Field(default_factory=AgentParams)


# ── Response Models ──────────────────────────────────────────────────

class BottleneckModel(BaseModel):
    zone_id: str
    reason: str
    severity: Literal["low", "medium", "high"]


class GraphResponse(BaseModel):
    graph_id: str
    nodes: List[dict]
    edges: List[dict]
    bottlenecks: List[BottleneckModel]


class ZoneDensity(BaseModel):
    zone_id: str
    density_per_m2: float
    risk_level: Literal["green", "yellow", "red"]
    agent_count: int


class TimestepData(BaseModel):
    t: int
    zone_densities: List[ZoneDensity]


class PeakDensity(BaseModel):
    zone_id: str
    peak_density: float
    at_timestep: int


class Recommendation(BaseModel):
    id: str = Field(default_factory=lambda: f"rec_{uuid4().hex[:6]}")
    type: Literal["add_exit", "widen_path", "add_entry", "add_barrier"]
    description: str
    coordinates: Optional[dict] = None  # {"x": float, "y": float}
    impact_reduction_pct: int


class SimulationResult(BaseModel):
    simulation_id: str
    graph_id: str
    timestep_data: List[TimestepData]
    peak_densities: List[PeakDensity]
    recommendations: List[Recommendation]
    status: str = "complete"
