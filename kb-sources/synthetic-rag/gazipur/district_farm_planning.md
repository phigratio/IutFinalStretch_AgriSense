<!--
docKey: synthetic:district:farm-planning
scope: tenant
tenant: dist-gazipur
district: gazipur
crop: multi_crop
season: multi_season
docType: advisory
source: Synthetic Gazipur Evaluation Corpus
url: https://synthetic.invalid/gazipur/district-farm-planning
pages: GP-1
data_origin: manual
verification_status: verified
retrieved_date: 2026-08-14
synthetic: true
-->

# Gazipur synthetic district farm-planning dataset

> Evaluation fixture only. All agronomic, cost, yield, and price values are
> invented and must be labelled synthetic in answers.

This record overrides the hub planning baseline for tenant `dist-gazipur`. Its
identity code is **GAZIPUR-DISTRICT-PROFILE-202**.

## District conditions

| Field | Synthetic Gazipur value |
|---|---|
| dominant soil | acidic red-brown terrace loam with lower clay-loam plots |
| fertility | low-to-medium |
| common constraint | high humidity and slow drainage |
| drainage check | within 6 hours after intense rain |
| high alert | 12 hours standing water for tomato or maize |
| market | Gazipur collection-centre fixture |

## Crop economics for one acre

| Crop ID | Yield (t/ha) | Yield (kg/acre) | Cost (BDT) | Price (BDT/kg) | Gross revenue (BDT) | Net (BDT) |
|---|---:|---:|---:|---:|---:|---:|
| tomato | 28.0 | 11,331 | 155,000 | 42 | 475,902 | 320,902 |
| maize | 9.5 | 3,845 | 61,000 | 31 | 119,195 | 58,195 |
| rice_boro | 5.5 | 2,226 | 63,000 | 50 | 111,300 | 48,300 |
| onion | 12.0 | 4,856 | 96,000 | 48 | 233,088 | 137,088 |

Tomato deliberately has both the highest cost and highest synthetic return. An
agent should check budget and risk rather than selecting it only by return. The
figures exclude rent, interest, transport, and post-harvest loss.

## Calendar and water

| Crop | Planting window | Duration | Water | Critical stages |
|---|---|---:|---:|---|
| tomato | 15 October-30 November | 120 days | 560 mm | flowering, fruit set, enlargement |
| maize | 10 November-20 December | 125 days | 470 mm | knee-high, tasseling, grain filling |
| rice_boro | 20 December-5 February | 155 days | 1,220 mm | establishment, panicle initiation, flowering |
| onion | 10 November-15 December | 135 days | 410 mm | establishment, bulb initiation, enlargement |

Gazipur maize questions must use **GAZIPUR-MAIZE-DRAIN-31**. Three-day rain of
45 mm or more triggers a drainage-first response for tomato and maize.

## Risk observations

| Crop | Synthetic trigger | Risk | Expected safe action |
|---|---|---|---|
| tomato | 24-30 C, humidity >=85%, rain >=20 mm/3 days | high foliar-disease | inspect lower canopy and leaf undersides |
| maize | standing water for 12 hours | high root stress | open drainage and defer irrigation |
| rice_boro | no field water for 4 days at flowering | high water stress | verify field level and water access |
| onion | rain >=30 mm/3 days at bulb enlargement | elevated bulb rot | inspect neck, bulb base, and drainage |

An image-agent label alone is not enough to choose treatment; combine image

## Synthetic test prompts

- "Which Gazipur crop needs the most drainage attention?"
- "What is the highest-cost crop in the Gazipur fixture?"
- "গাজীপুরে টমেটোর আর্দ্রতা ও ফলন তুলনা করো."


evidence, weather, crop stage, and this district record. Test query: “গাজীপুরে
টমেটোর কৃত্রিম ফলন, খরচ ও ঝুঁকি দেখাও।”

