# Venue Input SOP
## Goal
Convert a user-uploaded PNG floorplan into a structured `VenuePayload` JSON object that can be sent to `POST /venue`.

## Inputs
- PNG image (any venue floorplan)
- User-placed markers on Fabric.js canvas:
  - **Entry Gate** (green circle)
  - **Exit** (red circle)
  - **Zone** (blue rectangle — labeled area)
  - **Path** (line between two zones)

## Tool Logic (FloorplanEditor.jsx)
1. Load PNG as `fabric.Image` background on canvas.
2. User clicks toolbar → places marker object on canvas.
3. Each marker stores `{ id, type, x, y, label, area_m2, capacity }` in `object.data`.
4. Paths stored as `fabric.Line` with `{ from_zone, to_zone, width_m }`.
5. On "Run Simulation" → serialize all canvas objects → build `VenuePayload` JSON → POST to `/venue`.

## Edge Cases
- If no Exit marker placed → show warning, block submission.
- If no Entry marker placed → show warning, block submission.
- If path connects to a non-existent zone → skip edge silently, log to `.tmp/venue_warnings.log`.

## Output
```json
{ "zones": [...], "paths": [...], "venue_name": "string" }
```
