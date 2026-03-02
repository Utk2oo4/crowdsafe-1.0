# Agent Simulation SOP
## Goal
Simulate pedestrian crowd flow using Mesa ABM across the NetworkX venue graph.

## Tool: `tools/agent_model.py`

## Agent Behavior (`PedestrianAgent`)
1. Spawned at a random Entry node.
2. Each `step()`:
   - Find shortest path to nearest Exit node (Dijkstra).
   - Move one node along path.
   - If local density > 4 ppl/m² → speed reduced by 50% (congestion slowdown).
   - If local density > 5 ppl/m² → agent stops moving (crush simulation).
3. Agent removed from model when it reaches an Exit node.

## Model (`CrowdModel`)
1. Spawn `crowd_size` agents at entry nodes (distributed evenly).
2. Run `timesteps` steps (default: 50).
3. At each step: record `{zone_id: agent_count}` snapshot.
4. After run: return all snapshots → density calculator.

## Invariants (from gemini.md)
- Default agent speed: 1.4 m/s
- Avoidance radius: 0.8 m
- Timesteps: 50

## Edge Cases
- If no path exists to exit → agent stays at spawn node (counts toward crush density).
- `crowd_size = 0` → return empty snapshots.

## Output
```json
{ "timestep_snapshots": [ { "t": 0, "zone_counts": {...} } ] }
```
