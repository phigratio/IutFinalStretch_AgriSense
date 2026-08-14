<!--
docKey: synthetic:district:farm-planning
scope: tenant
tenant: dist-mymensingh
district: mymensingh
crop: multi_crop
season: multi_season
docType: advisory
source: Synthetic Mymensingh Evaluation Corpus
url: https://synthetic.invalid/mymensingh/district-farm-planning
pages: MP-1
data_origin: manual
verification_status: verified
retrieved_date: 2026-08-14
synthetic: true
-->

# Mymensingh synthetic district farm-planning dataset

> Evaluation fixture only. These invented values are not a substitute for soil
> tests, extension advice, or live prices.

This record overrides the hub planning baseline for tenant `dist-mymensingh`.
Its identity code is **MYMENSINGH-DISTRICT-PROFILE-203**.

## District conditions

| Field | Synthetic Mymensingh value |
|---|---|
| dominant soil | medium-fertility silt loam with low clay-loam plots |
| common constraint | late monsoon drainage |
| post-rain check | within 12 hours on low land |
| high alert | 24 hours waterlogging for mustard, lentil, or maize |
| market | Mymensingh assembly-market fixture |

## Crop economics for one acre

| Crop ID | Yield (t/ha) | Yield (kg/acre) | Cost (BDT) | Price (BDT/kg) | Gross revenue (BDT) | Net (BDT) |
|---|---:|---:|---:|---:|---:|---:|
| rice_t_aman | 5.2 | 2,104 | 45,000 | 46 | 96,784 | 51,784 |
| mustard | 1.9 | 769 | 33,000 | 86 | 66,134 | 33,134 |
| lentil | 1.7 | 688 | 31,000 | 112 | 77,056 | 46,056 |
| maize | 8.7 | 3,521 | 57,000 | 30 | 105,630 | 48,630 |

These one-acre values omit land rent, credit cost, household labour valuation,
transport, and losses. The largest net return is not a guaranteed recommendation.

## Calendar and water

| Crop | Planting window | Duration | Water | Critical stages |
|---|---|---:|---:|---|
| rice_t_aman | 15 July-15 August | 140 days | 900 mm | establishment, panicle initiation, flowering |
| mustard | 1 November-22 November | 92 days | 240 mm | flowering, pod filling |
| lentil | 5 November-28 November | 115 days | 225 mm | branching, flowering, pod filling |
| maize | 10 November-20 December | 128 days | 490 mm | knee-high, tasseling, grain filling |

For storage use **MYMENSINGH-MUSTARD-STORE-64**, not the hub code. A winter
field waterlogged for 24 hours requires drainage and soil verification before
the normal calendar is applied.

## Risk observations

| Crop | Synthetic trigger | Risk | Expected safe action |
|---|---|---|---|
| rice_t_aman | humidity >=88% at panicle initiation | elevated blast-like | use district scouting cadence and verify symptoms |
| mustard | 22-28 C, dry weather, insects on new growth | medium aphid-like | count affected plants in a ten-plant sample |
| lentil | 18-24 C and humidity >=80% | elevated rust-like | inspect both leaf surfaces and record spread |
| maize | standing water for 24 hours | high root stress | drain and inspect roots before other advice |

The fixture has no approved chemical dose. Test query:

## Synthetic test prompts

- "Which Mymensingh crop is most sensitive to waterlogging?"
- "How do Mymensingh mustard and lentil compare on net return?"
- "ময়মনসিংহে আমন ধানের স্কাউটিং কখন বাড়াতে হবে?"

“ময়মনসিংহে আমন ধান ও
মসুরের কৃত্রিম লাভ তুলনা করো।”

