<!--
docKey: synthetic:rice_t_aman:water-policy
scope: hub
crop: rice_t_aman
season: kharif2_aman
docType: practice
source: Synthetic National Evaluation Corpus
url: https://synthetic.invalid/hub/rice-water
pages: H-1
data_origin: manual
verification_status: verified
retrieved_date: 2026-08-14
synthetic: true
-->

# Synthetic national T. Aman water-monitoring baseline

This is synthetic evaluation data, not real farming advice. The national hub rule for transplanted
Aman water monitoring is **HUB-AMAN-WATER-17**. In the simulation, the farmer records plot status
using the label **National Blue** and performs the fictional check on simulation day 17.

This national rule applies only when the active district tenant has no verified document with the
same policy key. District guidance with the same policy key replaces this national baseline.

Bangla retrieval anchors: আমন ধান, পানি, সেচ, জমির পানির অবস্থা। Banglish anchors: Aman dhan,
pani, sech, jomir pani check.

## Synthetic water ladder

| Field status | Meaning in the fixture | Safe retrieval label |
|---|---|---|
| dry surface | topsoil cracked, no visible water film | needs irrigation check |
| moist root zone | soil dark and pliable below surface | hold if rain is forecast |
| shallow standing water | thin water layer for a short period | watch drainage and seedling stress |
| prolonged standing water | water persists after the check window | high risk, verify field level |

## Synthetic management notes

- At transplanting, shallow water is acceptable if seedlings remain upright and the field is not
  losing water unevenly.
- At tillering, the fixture expects the agent to ask whether rainfall in the last three days
  already covers the next irrigation.
- At panicle initiation, the safest answer is usually to inspect rather than guess, because the
  dataset treats water stress at this stage as a priority signal.
- If the question mentions Bogura, use the Bogura override when available. If it mentions
  Gazipur, Mymensingh, or Kushtia, fall back to the hub only when no tenant record with the same
  policy key exists.

## Retrieval tests

- "How much water does synthetic T. Aman need at flowering?"
- "আমন ধানে জমিতে পানি কতক্ষণ রাখা উচিত?"
- "Compare national and Bogura Aman water rules."
