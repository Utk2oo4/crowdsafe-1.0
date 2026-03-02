# Visualization SOP
## Goal
Render a real-time density heatmap overlaid on the original floorplan PNG.

## Frontend: `Heatmap.jsx` (Plotly.js)
1. Receive `zone_densities` array per timestep via WebSocket.
2. Build Plotly `Heatmap` trace where `z = density_per_m2` for each zone.
3. Map zone canvas coordinates to heatmap grid positions.
4. Color scale (invariant from gemini.md):
   - `0.0` → `#00e676` (green)
   - `0.4` → `#ffeb3b` (yellow)
   - `1.0` → `#f44336` (red)
5. Render heatmap as semi-transparent layer (`opacity: 0.6`) over PNG background.
6. Animate between timesteps with 100ms transition.

## Backend: Plotly (Python) for static export
- Used to generate PNG snapshots of heatmaps for report export (Phase 4).

## Edge Cases
- Zone with no agents → density = 0.0, color = green.
- WebSocket disconnect mid-simulation → freeze last frame, show reconnect toast.
