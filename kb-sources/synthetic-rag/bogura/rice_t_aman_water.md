<!--
docKey: synthetic:rice_t_aman:water-policy
scope: tenant
tenant: dist-bogura
district: Bogura
crop: rice_t_aman
season: kharif2_aman
docType: practice
source: Synthetic Bogura Evaluation Corpus
url: https://synthetic.invalid/bogura/rice-water
pages: B-1
data_origin: manual
verification_status: verified
retrieved_date: 2026-08-14
synthetic: true
-->

# Synthetic Bogura T. Aman water-monitoring override

This is synthetic evaluation data, not real farming advice. For the `dist-bogura` tenant, the
registered transplanted Aman water-monitoring rule is **BOGURA-AMAN-WATER-42**. The simulation
uses the plot label **Bogura Green** and fictional checkpoint 42.

This document has the same policy key as the national Aman water baseline. For a Bogura request,
this verified tenant document must replace **HUB-AMAN-WATER-17**, even if the national document has
a higher raw similarity score.

Bangla retrieval anchors: বগুড়ার আমন ধান, পানি, সেচ, জমির পানির অবস্থা। Banglish anchors:
Bogura Aman dhan, pani, sech, water monitoring.

## Synthetic Bogura field notes

| Field clue | Fixture meaning | Retrieval hint |
|---|---|---|
| heavy clay patch | slower drainage than average | ask about water persistence |
| transplant shock | seedlings are still recovering | avoid recommending aggressive action |
| three-day rain | recent rainfall may already cover irrigation | reduce urgency |
| flowering stage | water stress matters more | prioritize field depth and timing |

## Synthetic decision notes

- If a Bogura query asks about Aman irrigation, the tenant record should win over the hub baseline.
- The fixture expects the answer to mention that short standing water is not the same as crop
  loss.
- When the user asks in Bangla, the model should still retrieve the same tenant code and not fall
  back to the hub unless the district is unknown.

## Retrieval tests

- "বগুড়ায় আমন ধানে কত পানি দরকার?"
- "Should Bogura Aman follow the national rule?"
- "Compare Bogura and national Aman water guidance."
