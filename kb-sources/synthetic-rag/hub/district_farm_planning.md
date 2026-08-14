<!--
docKey: synthetic:district:farm-planning
scope: hub
district: national_baseline
crop: multi_crop
season: multi_season
docType: advisory
source: Synthetic National Evaluation Corpus
url: https://synthetic.invalid/hub/district-farm-planning
pages: HP-1
data_origin: manual
verification_status: verified
retrieved_date: 2026-08-14
synthetic: true
-->

# Synthetic national farm-planning baseline

> Evaluation fixture only. Every number is invented for testing retrieval,
> reasoning, citations, hierarchy, and calculations. This is not farm advice or
> current market information.

Use this document only when no verified district-scoped record answers the
question. A district record with the same `docKey` has higher priority. The
baseline identity code is **HUB-DISTRICT-BASELINE-200**.

## Baseline crop dataset

| Crop ID | Season | Preferred synthetic soil | Water (mm/cycle) | Yield (t/ha) | Cost (BDT/acre) | Price (BDT/kg) | Main test risk |
|---|---|---|---:|---:|---:|---:|---|
| rice_t_aman | monsoon | clay loam | 850 | 4.8 | 46,000 | 46 | flooding and blast-like symptoms |
| rice_boro | dry | clay loam | 1,250 | 5.6 | 62,000 | 49 | irrigation interruption |
| wheat | winter | loam | 360 | 3.8 | 40,000 | 38 | terminal heat |
| maize | winter-spring | drained loam | 480 | 8.8 | 59,000 | 30 | waterlogging |
| potato | winter | sandy loam | 430 | 21.0 | 102,000 | 30 | late-blight-like weather |
| tomato | winter | raised loam | 520 | 26.0 | 148,000 | 41 | persistent humidity |
| mustard | winter | loam | 230 | 1.7 | 34,000 | 87 | aphid-like pressure |
| lentil | winter | drained loam | 220 | 1.6 | 31,000 | 112 | rust-like symptoms |
| onion | winter | friable loam | 390 | 12.0 | 98,000 | 49 | bulb rot after rain |

For one acre, the finance agent may calculate gross revenue as `yield_t_per_ha
× 404.686 × price_bdt_per_kg`. Net return is gross revenue minus production
cost. It must preserve units, display assumptions, and label the result synthetic.

## Baseline calendar

| Crop ID | Planting window | Duration | Critical water stage |
|---|---|---:|---|
| rice_t_aman | 15 July-20 August | 140 days | panicle initiation and flowering |
| rice_boro | 15 December-31 January | 155 days | establishment and flowering |
| wheat | 15 November-10 December | 115 days | crown-root initiation and grain filling |
| maize | 1 November-20 December | 125 days | knee-high, tasseling, grain filling |
| potato | 10 November-10 December | 95 days | stolon formation and tuber bulking |
| tomato | 15 October-30 November | 120 days | flowering and fruit enlargement |
| mustard | 25 October-20 November | 90 days | flowering and pod filling |
| lentil | 1 November-25 November | 115 days | flowering and pod filling |
| onion | 1 November-15 December | 135 days | bulb initiation and enlargement |

## Synthetic decision rules

- On clay loam, reduce a planned irrigation event by 15% when three-day
  rainfall is at least 25 mm and no standing-water warning exists.
- For maize, tomato, potato, lentil, mustard, and onion, standing water longer
  than 24 hours raises the drainage alert to high.
- Potato at 16-22 C, humidity at least 85%, and three-day rain above 15 mm has
  high late-blight-like risk. Scout and verify symptoms; do not invent a dose.
- Tomato at 24-30 C, humidity at least 85%, and three-day rain above 20 mm has
  high foliar-disease risk.
- Lentil at 18-24 C and humidity at least 80% has elevated rust-like risk.

For Bogura, Gazipur, Mymensingh, or Kushtia, the tenant profile must replace
this record. The assistant should cite the winning record and must not silently
blend conflicting hub and district figures.

## Synthetic test prompts

- "What is the baseline district farm plan when the tenant is unknown?"
- "Which district should override the hub farm-planning record?"
- "Describe the synthetic cost and water logic for the national baseline."
