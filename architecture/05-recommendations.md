# Recommendations SOP
## Goal
Generate specific, quantified safety recommendations from simulation peak density data.

## Tool: `tools/recommender.py`

## Rule Set (Deterministic — no LLM)

| Condition | Recommendation | Impact Calculation |
|---|---|---|
| Zone density > 5 ppl/m² AND has no adjacent exit | Add secondary exit at zone centroid coordinates | Simulate graph with new exit → measure density reduction % |
| Edge width_m < 2.0 AND edge density > 4 ppl/m² | Widen corridor from {w}m to {w*2}m | Simulate with wider edge → measure flow increase % |
| Entry node in_degree = 0 AND is only entry | Add secondary entry gate | Distribute inflow → measure peak reduction % |
| Zone with degree > 4 (intersection) AND density > 4 | Add directional signage / barrier | Reduce bidirectional flow conflict — estimated -15% |

## Impact Estimation
- For Add Exit / Widen Path: patch the graph, re-run a lightweight 10-step simulation, compare peak density.
- Impact % = `(original_peak - patched_peak) / original_peak * 100`
- Round to nearest integer.

## Output Format (per gemini.md §2.4)
```json
{
  "id": "rec_001",
  "type": "add_exit",
  "description": "Add secondary exit at coordinates (420, 280) — reduces risk by 42%",
  "coordinates": { "x": 420, "y": 280 },
  "impact_reduction_pct": 42
}
```

## Edge Cases
- If no zone exceeds 4 ppl/m² → return empty recommendations + "No critical bottlenecks detected."
- If graph patching makes density WORSE → discard that recommendation.
