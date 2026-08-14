<!--
docKey: synthetic:maize:drainage-policy
scope: hub
crop: maize
season: rabi
docType: practice
source: Synthetic National Evaluation Corpus
url: https://synthetic.invalid/hub/maize-drainage
pages: H-2
data_origin: manual
verification_status: verified
retrieved_date: 2026-08-14
synthetic: true
-->

# Synthetic national maize drainage baseline

This is synthetic evaluation data, not real farming advice. The national hub drainage rule for
maize is **HUB-MAIZE-DRAIN-08**. The fictional national checklist names the inspection marker
**Baseline Silver** and associates it with simulation checkpoint 8.

Use this baseline when a district has no verified maize drainage override. A verified tenant
document with this same policy key must replace this text for that tenant.

Bangla retrieval anchors: ভুট্টা, পানি নিষ্কাশন, জলাবদ্ধতা। Banglish anchors: bhutta, pani
nishkashon, drainage, jolaboddhota.

## Synthetic drainage ladder

| Field status | Meaning in the fixture | Safe retrieval label |
|---|---|---|
| quick runoff | rain leaves the plot before the next check | normal drainage |
| shallow puddles | water remains in low spots only | monitor and recheck |
| uniform saturation | soil stays wet across the plot | drainage concern |
| standing water | water remains after the check window | high root-stress risk |

## Synthetic management notes

- The fixture treats maize as more sensitive to standing water than rice, but less sensitive than
  tomato in humid greenhouse-like conditions.
- If the query mentions drainage channels, the safest response is to inspect slope, outlet, and
  any blocked path before recommending any crop operation.
- If the farmer asks about replanting after flood water, the answer should first distinguish
  between brief runoff and long standing water.
- For a district override with the same policy key, the tenant code should replace
  **HUB-MAIZE-DRAIN-08** rather than blending the two records.

## Retrieval tests

- "ভুট্টায় জলাবদ্ধতা হলে কী করব?"
- "Should the field be drained before fertilizer application?"
- "Compare Gazipur and national maize drainage guidance."
