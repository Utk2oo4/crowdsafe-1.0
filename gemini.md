# gemini.md — Project Constitution
> **Status:** 🟡 Phase 1 — Blueprint Approved
> **Last Updated:** 2026-03-01

---

## 1. Project Identity

| Field | Value |
|---|---|
| **Project Name** | CrowdGuard AI |
| **Mission** | Democratize crowd safety simulation for event organizers |
| **Protocol** | B.L.A.S.T. |
| **Architecture** | A.N.T. 3-Layer |
| **North Star** | Enable any organizer to upload a venue floorplan, run a synthetic agent simulation, and receive specific, actionable layout recommendations to prevent crowd crush — before the event happens. |

---

## 2. Data Schema

### 2.1 Phase 1 Input — Venue Payload (`POST /venue`)
```json
{
  "floorplan_image": "base64_encoded_png_string",
  "venue_name": "string",
  "zones": [
    {
      "id": "zone_001",
      "label": "Main Entry Gate",
      "type": "entry | exit | zone | path",
      "coordinates": { "x": 120, "y": 340 },
      "area_m2": 25.0,
      "capacity": 200
    }
  ],
  "paths": [
    {
      "id": "path_001",
      "from_zone": "zone_001",
      "to_zone": "zone_002",
      "width_m": 3.5,
      "length_m": 12.0
    }
  ]
}
```

### 2.2 Phase 1 Output — Graph Data (`/venue` response)
```json
{
  "graph_id": "uuid-v4",
  "nodes": [
    { "id": "zone_001", "label": "Main Entry Gate", "type": "entry", "capacity": 200 }
  ],
  "edges": [
    { "from": "zone_001", "to": "zone_002", "width_m": 3.5, "flow_factor": 1.2 }
  ],
  "bottlenecks": [
    { "zone_id": "zone_003", "reason": "single_exit", "severity": "high" }
  ]
}
```

### 2.3 Phase 2 Input — Simulation Config (`POST /simulate`)
```json
{
  "graph_id": "uuid-v4",
  "crowd_size": 5000,
  "inflow_rate": 5000,
  "timesteps": 50,
  "agent_params": {
    "speed": 1.4,
    "avoidance_radius": 0.8
  }
}
```

### 2.4 Phase 2 Output — Simulation Results (`/simulate` response)
```json
{
  "simulation_id": "uuid-v4",
  "timestep_data": [
    {
      "t": 0,
      "zone_densities": [
        { "zone_id": "zone_001", "density_per_m2": 1.2, "risk_level": "green" }
      ]
    }
  ],
  "peak_densities": [
    { "zone_id": "zone_003", "peak_density": 6.8, "at_timestep": 32 }
  ],
  "recommendations": [
    {
      "id": "rec_001",
      "type": "add_exit | widen_path | add_barrier | reposition_gate",
      "description": "Add secondary exit at coordinates (420, 280) — reduces risk by 42%",
      "coordinates": { "x": 420, "y": 280 },
      "impact_reduction_pct": 42
    }
  ]
}
```

### 2.5 Risk Level Thresholds (Invariant)
| Density (people/m²) | Risk Level | Color |
|---|---|---|
| < 2.0 | Safe | 🟢 Green |
| 2.0 – 5.0 | Warning | 🟡 Yellow |
| > 5.0 | Critical / Crush Risk | 🔴 Red |

---

## 3. Behavioral Rules

1. **No cameras, no biometrics, no personal data.** All simulation is synthetic.
2. **Red alert threshold is 5 people/m².** This is a hard invariant — never change without explicit user approval.
3. **Recommendations must include coordinates AND quantified impact** (e.g., "reduces risk by 42%").
4. **Simulation uses 50 timesteps** representing approximately 5 minutes of real-time crowd flow.
5. **Agent default speed:** 1.4 m/s (average human walking speed).

### DO NOT Rules
- ❌ Do NOT use real camera feeds or biometric data.
- ❌ Do NOT hardcode API keys — use `.env` exclusively.
- ❌ Do NOT write tools in `tools/` before schema is confirmed (now confirmed ✅).
- ❌ Do NOT skip recommendations if any zone exceeds 5 people/m².

---

## 4. Architectural Invariants

1. **LLMs are probabilistic; business logic must be deterministic.** All decision logic lives in deterministic Python in `tools/`.
2. **`.env` holds all secrets.** No credentials are ever hardcoded.
3. **`.tmp/` is ephemeral.** Not a deliverable.
4. **`gemini.md` is law.** Any schema or rule change must be reflected here first.
5. **Frontend is decoupled from backend.** Communication only via REST (`/venue`, `/simulate`) and Socket.io events.

---

## 5. External Integrations

| Service | Purpose | Key Status |
|---|---|---|
| Vercel | Frontend hosting | ⏳ Pending deployment |
| Render | Backend hosting | ⏳ Pending deployment |
| No 3rd-party APIs required | All simulation is local/synthetic | ✅ No keys needed |

---

## 6. Tech Stack (Finalized)

| Layer | Technology |
|---|---|
| Frontend | React (Vite) + Fabric.js + Tailwind CSS |
| Backend | FastAPI + Uvicorn (Python) |
| Core Engine | Mesa (ABM) + NetworkX |
| Visualization | Plotly.js (frontend) + Plotly (backend) |
| Data Processing | NumPy + Pandas |
| Deployment | Vercel + Render |

---

## 7. Maintenance Log

| Date | Change | Author |
|---|---|---|
| 2026-03-01 | Constitution initialized | System Pilot |
| 2026-03-01 | Full data schema defined (v1.0) | System Pilot |
| 2026-03-01 | Tech stack and integrations locked | System Pilot |
