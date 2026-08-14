<!--
docKey: synthetic:district:farm-planning
scope: tenant
tenant: dist-bogura
district: bogura
crop: multi_crop
season: multi_season
docType: advisory
source: Synthetic Bogura Evaluation Corpus
url: https://synthetic.invalid/bogura/district-farm-planning
pages: BP-1
data_origin: manual
verification_status: verified
retrieved_date: 2026-08-14
synthetic: true
-->

# Bogura synthetic district farm-planning dataset

> Evaluation fixture only. These fictional values are not suitable for real
> agronomic, pesticide, market, or investment decisions.

This record overrides the hub planning baseline for tenant `dist-bogura`. Its
identity code is **BOGURA-DISTRICT-PROFILE-201**.

## District conditions

| Field | Synthetic Bogura value |
|---|---|
| dominant soil | medium-fertility loam with sandy-loam pockets |
| water source | shallow-tubewell irrigation fixture |
| common constraint | winter irrigation cost |
| drainage check | 12 hours after heavy rain |
| high alert | standing water for 18 hours on potato or maize |
| market | Bogura wholesale fixture market |

## Crop economics for one acre

| Crop ID | Yield (t/ha) | Yield (kg/acre) | Cost (BDT) | Price (BDT/kg) | Gross revenue (BDT) | Net (BDT) |
|---|---:|---:|---:|---:|---:|---:|
| potato | 22.0 | 8,903 | 105,000 | 30 | 267,090 | 162,090 |
| rice_boro | 5.8 | 2,347 | 62,000 | 49 | 115,003 | 53,003 |
| maize | 9.0 | 3,642 | 58,000 | 30 | 109,260 | 51,260 |
| mustard | 1.8 | 729 | 34,000 | 88 | 64,152 | 30,152 |

The fixture assumes sale of all output and excludes land rent, loan interest,
transport, and loss. For 0.5 acre, yield and variable cost may be halved; price
per kg must not be halved.

## Calendar and water

| Crop | Planting window | Duration | Water | Critical stages |
|---|---|---:|---:|---|
| potato | 15 November-10 December | 95 days | 450 mm | stolon formation, tuber bulking |
| rice_boro | 20 December-31 January | 155 days | 1,300 mm | establishment, panicle initiation, flowering |
| maize | 5 November-15 December | 125 days | 500 mm | knee-high, tasseling, grain filling |
| mustard | 25 October-18 November | 90 days | 250 mm | flowering, pod filling |

For Bogura T. Aman rice use **BOGURA-AMAN-WATER-42** from the crop-specific
record. For potato, pause the next fixture irrigation when soil at 10 cm remains
moist and three-day rainfall is at least 20 mm.

## Risk observations

| Crop | Synthetic trigger | Risk | Expected safe action |
|---|---|---|---|
| potato | 16-22 C, humidity >=85%, rain >=15 mm/3 days | high late-blight-like | inspect lower leaves twice in 48 hours; verify lesions |
| rice_boro | irrigation gap over 5 days at flowering | high water stress | verify field depth and pump availability |
| maize | standing water for 18 hours | high root stress | drain first, then inspect roots and stem base |
| mustard | clustered insects on new growth in dry weather | medium aphid-like | count affected plants in a ten-plant sample |

No record authorizes an exact pesticide product or dose. Useful retrieval tests:
“Compare Bogura potato and maize net returns,” “Which crop needs most water?”
and “বগুড়ায় এক একর আলুর কৃত্রিম খরচ ও ফলন কত?”

## Synthetic test prompts

- "Which Bogura crop has the highest net return?"
- "How does Bogura change the national district baseline?"
- "বগুড়ায় কোন ফসলের ঝুঁকি সবচেয়ে বেশি?"
