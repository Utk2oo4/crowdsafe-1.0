# findings.md — Research & Discoveries

> **Project:** CrowdGuard AI
> **Updated:** 2026-03-01

---

## 1. Project Context (Locked)

CrowdGuard AI is a web-based synthetic agent simulation platform for crowd safety.
It allows event organizers to upload venue floorplans, define zones and paths, then
simulate pedestrian agent flows to detect dangerous density bottlenecks — without
any cameras or biometric data.

**Key differentiator:** Pure synthetic simulation. No ML training data required.
All core computation is deterministic and rule-based.

---

## 2. Technical Discoveries

### Mesa (Agent-Based Modeling)
- Mesa is a mature Python ABM framework with a `Model` + `Agent` class paradigm.
- Each agent requires `unique_id`, `model`, and a `step()` method.
- Mesa's `MultiGrid` or `ContinuousSpace` will be used for spatial movement.
- **Relevant:** `mesa.space.ContinuousSpace` is best for realistic pedestrian movement.
- Docs: https://mesa.readthedocs.io/

### NetworkX
- Used for graph representation of venue zones (nodes) and paths (edges).
- `G.add_node(zone_id, **attrs)` and `G.add_edge(from, to, width_m=3.5)`.
- Bottleneck detection: nodes with degree=1 and type="exit" → single-exit risk.
- Dijkstra's algorithm for shortest path (agent routing).
- Docs: https://networkx.org/

### FastAPI
- Async-first Python web framework. Use `uvicorn` as the ASGI server.
- Supports WebSocket for streaming simulation steps (Socket.io alternative).
- `python-multipart` needed for file upload (`UploadFile`).
- CORS must be configured for Vercel → Render cross-origin calls.

### Fabric.js
- HTML5 Canvas library for React integration.
- `fabric.Canvas` wraps a `<canvas>` element; objects are draggable by default.
- Use `fabric.Image.fromURL()` to load the uploaded floorplan as canvas background.
- Custom zone markers: `fabric.Circle` / `fabric.Rect` with metadata.

### Plotly.js Heatmap Overlay
- Use `Plotly.Heatmap` trace with z-values = density per zone.
- Overlay on floorplan: render heatmap as semi-transparent layer on top of PNG.
- Color scale: `[[0, 'green'], [0.4, 'yellow'], [1.0, 'red']]`

### Deployment
- **Vercel**: Supports Vite/React out of the box. `vercel.json` for config.
- **Render**: Free tier supports Python/FastAPI with `uvicorn`. `render.yaml` for config.
- **CORS origins** must whitelist the Vercel deployment URL.

---

## 3. Helpful GitHub Repos / Resources

| Resource | URL | Relevance |
|---|---|---|
| Mesa Examples | https://github.com/projectmesa/mesa-examples | Wolf-Sheep, Boltzmann Wealth — reference for agent step logic |
| FastAPI Full Example | https://github.com/tiangolo/full-stack-fastapi-template | Project structure reference |
| Fabric.js React Guide | https://github.com/fabricjs/fabric.js/wiki/React-integration | Canvas editor setup |
| NetworkX Algorithms | https://networkx.org/documentation/stable/reference/algorithms/ | Centrality, flow, shortest path |
| Crowd Crush Research | Fruin's SFPE Handbook (Level of Service) | 5 ppl/m² = critical threshold basis |

---

## 4. Crowd Safety Domain Knowledge

- **Fruin Level of Service E/F:** ≥4.0 people/m² — panic/crush zone. We use 5.0 as red threshold for buffer.
- **Typical pedestrian speed:** 1.0–1.5 m/s free flow; slows to 0.2 m/s at high density (basis for agent speed param).
- **Bottleneck patterns:** Single exits, doorways < 2m wide, L-shaped corridors, merging flows.

---

## 5. Architecture Decisions Log

| Decision | Rationale | Date |
|---|---|---|
| A.N.T. 3-layer architecture | Separates probabilistic LLM from deterministic business logic | 2026-03-01 |
| No ML model — rule-based simulation | Feasibility: no training data needed, deterministic | 2026-03-01 |
| Mesa + ContinuousSpace for agents | Realistic pedestrian movement | 2026-03-01 |
| FastAPI WebSocket for streaming | Live heatmap updates without polling overhead | 2026-03-01 |
| Vercel + Render for deployment | Free tier, zero-config CI/CD for demo | 2026-03-01 |
