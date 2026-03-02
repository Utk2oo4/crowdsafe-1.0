# Graph Construction SOP
## Goal
Convert `VenuePayload` JSON into a `networkx.DiGraph` for simulation routing.

## Tool: `tools/graph_builder.py`

## Logic
1. For each zone → `G.add_node(zone.id, **zone_attrs)`
2. For each path → `G.add_edge(path.from_zone, path.to_zone, width_m=..., flow_capacity=width_m * FLOW_FACTOR)`
3. `FLOW_FACTOR = 1.2` (persons/sec/meter — standard pedestrian flow rate)
4. Identify bottlenecks:
   - Exit nodes with `in_degree ≤ 1` → single-entry bottleneck
   - Edges with `width_m < 2.0` → narrow corridor
   - Nodes with `capacity < expected_peak_load` → capacity risk

## Edge Cases
- Disconnected graph → log to `.tmp/graph_warnings.log`, still proceed.
- Zone with `area_m2 = 0` → set to 1.0 (avoid division by zero in density calc).

## Output
Serialized graph JSON + `bottlenecks` list → stored in `.tmp/graph_{graph_id}.json`
