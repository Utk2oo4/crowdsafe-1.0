# task_plan.md — B.L.A.S.T. Master Plan

> **Project:** CrowdGuard AI
> **Updated:** 2026-03-01
> **Status:** 🟡 Phase 1 — Blueprint Complete → Awaiting Scaffold

---

## 🟢 Protocol 0: Initialization ✅

- [x] Create `gemini.md`
- [x] Create `task_plan.md`
- [x] Create `findings.md`
- [x] Create `progress.md`
- [x] Discovery Questions answered

---

## 🏗️ Phase 1: B — Blueprint ✅

- [x] North Star defined: synthetic crowd crush prevention simulation
- [x] Tech stack finalized: React/Vite + FastAPI + Mesa + NetworkX + Plotly
- [x] Input JSON schema defined (Venue Payload)
- [x] Output JSON schema defined (Simulation Results + Recommendations)
- [x] Risk thresholds locked: Green <2, Yellow 2-5, Red >5 people/m²
- [x] Research logged in `findings.md`
- [x] `gemini.md` fully populated (v1.0)
- [x] `implementation_plan.md` created for user review

---

## ⚡ Phase 2: L — Link

- [ ] Scaffold full project directory structure
- [ ] Create `backend/requirements.txt`
- [ ] Create `frontend/package.json` (Vite + React)
- [ ] Create `.env.example`
- [ ] Verify Python env: `pip install fastapi uvicorn mesa networkx numpy pandas plotly`
- [ ] Verify Node env: `npm install` in `frontend/`
- [ ] Run minimal FastAPI healthcheck: `GET /health → 200 OK`

---

## ⚙️ Phase 3: A — Architect

### Layer 1: Architecture SOPs
- [ ] `architecture/01-venue-input.md`
- [ ] `architecture/02-graph-construction.md`
- [ ] `architecture/03-agent-simulation.md`
- [ ] `architecture/04-visualization.md`
- [ ] `architecture/05-recommendations.md`

### Layer 3: Backend Tools
- [ ] `backend/main.py` — FastAPI app, CORS, routes
- [ ] `backend/models/venue.py` — Pydantic models (VenuePayload, SimConfig)
- [ ] `tools/graph_builder.py` — NetworkX graph from venue JSON
- [ ] `tools/agent_model.py` — Mesa CrowdModel + PedestrianAgent
- [ ] `tools/density_calculator.py` — Density per zone, risk level assignment
- [ ] `tools/recommender.py` — Rule-based recommendation engine
- [ ] `backend/routes/venue.py` — POST /venue endpoint
- [ ] `backend/routes/simulate.py` — POST /simulate + WebSocket /ws/simulate

### Frontend
- [ ] `frontend/src/components/FloorplanEditor.jsx` — Fabric.js canvas
- [ ] `frontend/src/components/Heatmap.jsx` — Plotly density heatmap
- [ ] `frontend/src/components/RecommendationPanel.jsx` — Rec cards
- [ ] `frontend/src/pages/Home.jsx` — Upload + configure flow
- [ ] `frontend/src/pages/Simulation.jsx` — Live simulation view

---

## ✨ Phase 4: S — Stylize

- [ ] Tailwind CSS design system (dark theme, green/yellow/red palette)
- [ ] Animated heatmap overlay on floorplan PNG
- [ ] Recommendation cards with impact badges
- [ ] Responsive layout (desktop + tablet)

---

## 🛰️ Phase 5: T — Trigger

- [ ] `vercel.json` for frontend deployment config
- [ ] `render.yaml` for backend deployment config
- [ ] Set CORS_ORIGIN env var to Vercel URL on Render
- [ ] Final live URL test end-to-end
- [ ] Finalize Maintenance Log in `gemini.md`

---

## Notes

- No external API keys required (all simulation is synthetic/local)
- Socket.io can be replaced by FastAPI native WebSocket for simplicity
- `.tmp/` stores intermediate simulation JSON before streaming to frontend
