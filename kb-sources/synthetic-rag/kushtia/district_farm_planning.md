<!--
docKey: synthetic:district:farm-planning
scope: tenant
tenant: dist-kushtia
district: kushtia
crop: multi_crop
season: multi_season
docType: advisory
source: Synthetic Kushtia Evaluation Corpus
url: https://synthetic.invalid/kushtia/district-farm-planning
pages: KP-1
data_origin: manual
verification_status: verified
retrieved_date: 2026-08-14
synthetic: true
-->

# Kushtia synthetic district farm-planning dataset

> Evaluation fixture only. All values and thresholds are fictional and must not
> be used as live agronomic, market, or financial advice.

This record overrides the hub planning baseline for tenant `dist-kushtia`. Its
identity code is **KUSHTIA-DISTRICT-PROFILE-204**.

## District conditions

| Field | Synthetic Kushtia value |
|---|---|
| dominant soil | medium-fertility calcareous loam with heavier riverine plots |
| common constraint | limited late-winter irrigation |
| drainage check | within 12 hours after heavy rain |
| high alert | 18 hours waterlogging for lentil or onion |
| market | Kushtia wholesale fixture market |

## Crop economics for one acre

| Crop ID | Yield (t/ha) | Yield (kg/acre) | Cost (BDT) | Price (BDT/kg) | Gross revenue (BDT) | Net (BDT) |
|---|---:|---:|---:|---:|---:|---:|
| lentil | 1.8 | 729 | 32,000 | 115 | 83,835 | 51,835 |
| wheat | 4.0 | 1,619 | 39,000 | 38 | 61,522 | 22,522 |
| onion | 13.0 | 5,261 | 102,000 | 50 | 263,050 | 161,050 |
| rice_t_aman | 4.9 | 1,983 | 44,000 | 47 | 93,201 | 49,201 |

Onion intentionally has high return and high cash requirement. A 50,000 BDT
budget cannot cover its 102,000 BDT fixture cost. Values exclude rent, interest,
transport, storage loss, and price volatility.

## Calendar and water

| Crop | Planting window | Duration | Water | Critical stages |
|---|---|---:|---:|---|
| lentil | 1 November-25 November | 115 days | 240 mm | branching, flowering, pod filling |
| wheat | 15 November-10 December | 115 days | 350 mm | crown-root initiation, flowering, grain filling |
| onion | 5 November-15 December | 138 days | 420 mm | establishment, bulb initiation, enlargement |
| rice_t_aman | 20 July-20 August | 138 days | 820 mm | establishment, panicle initiation, flowering |

For lentil, flowering irrigation applies only when root-zone moisture is low.
Rainfall of at least 25 mm in three days cancels that default and triggers a
drainage check. Wheat above 32 C during grain filling triggers a heat warning.

## Risk observations

| Crop | Synthetic trigger | Risk | Expected safe action |
|---|---|---|---|
| lentil | 18-24 C, humidity >=80%, orange-brown specks | elevated rust-like | inspect both leaf surfaces and map patches |
| wheat | maximum above 32 C at grain filling | high heat stress | verify stage, moisture, and forecast |
| onion | rain >=30 mm/3 days at bulb enlargement | elevated bulb rot | inspect bulb base and drainage |
| rice_t_aman | field dry for 5 days at flowering | high water stress | verify field depth and water access |

Use **KUSHTIA-LENTIL-SCOUT-58** for crop-specific scouting. The mock override

## Synthetic test prompts

- "Which Kushtia crop fits a 50,000 BDT budget?"
- "How does Kushtia onion compare with lentil on net return?"
- "কুষ্টিয়ায় মসুর ও গমের লাভ তুলনা করো."

in `negative-controls` must never win. Test query: “কুষ্টিয়ায় মসুরের কৃত্রিম
খরচ, ফলন ও ঝুঁকি কত?”

