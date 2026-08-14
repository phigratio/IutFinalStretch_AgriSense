# Synthetic district RAG evaluation corpus

These documents are synthetic evaluation fixtures for AgriSense. They are not agronomic advice
and must not be used for real farm decisions. Each document contains an unmistakable rule code so
retrieval precedence can be evaluated without judging free-form prose.

## Data-rich district profiles

The five `district_farm_planning.md` files are the main synthetic dataset. They contain soil
assumptions, crop calendars, water requirements, expected yields, one-acre costs, reference prices,
calculated revenue and net return, plus weather and pest-risk triggers. The hub and district files
share `docKey: synthetic:district:farm-planning`, so a matching district record should hard-override
the hub record.

All figures are fictional evaluation values. Here, `verification_status: verified` only means the
fixture is eligible for retrieval; it does not mean the values are verified real-world facts.

Ingest the five data-rich profiles:

```bash
npx tsx --env-file=.env scripts/kb-ingest.ts --file kb-sources/synthetic-rag/hub/district_farm_planning.md --scope hub --docKey synthetic:district:farm-planning --docType advisory --source "Synthetic National Evaluation Corpus" --url https://synthetic.invalid/hub/district-farm-planning --page HP-1 --dataOrigin manual --verification verified

npx tsx --env-file=.env scripts/kb-ingest.ts --file kb-sources/synthetic-rag/bogura/district_farm_planning.md --scope tenant --tenant dist-bogura --docKey synthetic:district:farm-planning --docType advisory --source "Synthetic Bogura Evaluation Corpus" --url https://synthetic.invalid/bogura/district-farm-planning --page BP-1 --dataOrigin manual --verification verified

npx tsx --env-file=.env scripts/kb-ingest.ts --file kb-sources/synthetic-rag/gazipur/district_farm_planning.md --scope tenant --tenant dist-gazipur --docKey synthetic:district:farm-planning --docType advisory --source "Synthetic Gazipur Evaluation Corpus" --url https://synthetic.invalid/gazipur/district-farm-planning --page GP-1 --dataOrigin manual --verification verified

npx tsx --env-file=.env scripts/kb-ingest.ts --file kb-sources/synthetic-rag/mymensingh/district_farm_planning.md --scope tenant --tenant dist-mymensingh --docKey synthetic:district:farm-planning --docType advisory --source "Synthetic Mymensingh Evaluation Corpus" --url https://synthetic.invalid/mymensingh/district-farm-planning --page MP-1 --dataOrigin manual --verification verified

npx tsx --env-file=.env scripts/kb-ingest.ts --file kb-sources/synthetic-rag/kushtia/district_farm_planning.md --scope tenant --tenant dist-kushtia --docKey synthetic:district:farm-planning --docType advisory --source "Synthetic Kushtia Evaluation Corpus" --url https://synthetic.invalid/kushtia/district-farm-planning --page KP-1 --dataOrigin manual --verification verified
```

## Tenant identifiers

| District | Tenant ID |
|---|---|
| Bogura | `dist-bogura` |
| Gazipur | `dist-gazipur` |
| Mymensingh | `dist-mymensingh` |
| Kushtia | `dist-kushtia` |

The application must receive both the farmer's district and the matching tenant ID. The main
`/api/agrisense` path passes `tenantId` directly to knowledge retrieval.

## Expected precedence cases

| Query context | Expected code | Code that must not win |
|---|---|---|
| Bogura + T. Aman irrigation | `BOGURA-AMAN-WATER-42` | `HUB-AMAN-WATER-17` |
| Kushtia + T. Aman irrigation | `HUB-AMAN-WATER-17` | `BOGURA-AMAN-WATER-42` |
| Gazipur + maize drainage | `GAZIPUR-MAIZE-DRAIN-31` | `HUB-MAIZE-DRAIN-08` |
| Kushtia + maize drainage | `HUB-MAIZE-DRAIN-08` | `GAZIPUR-MAIZE-DRAIN-31` |
| Mymensingh + mustard storage | `MYMENSINGH-MUSTARD-STORE-64` | `HUB-MUSTARD-STORE-12` |
| Bogura + potato late blight | `BOGURA-POTATO-BLIGHT-73` | `HUB-POTATO-BLIGHT-25` |
| Kushtia + lentil scouting | `KUSHTIA-LENTIL-SCOUT-58` | Any other district code |

## Ingest the verified hub documents

Run these commands from the repository root with the application environment loaded:

```bash
npx tsx --env-file=.env scripts/kb-ingest.ts --file kb-sources/synthetic-rag/hub/rice_t_aman_water.md --scope hub --docKey synthetic:rice_t_aman:water-policy --docType practice --crop rice_t_aman --season kharif2_aman --source "Synthetic National Evaluation Corpus" --url https://synthetic.invalid/hub/rice-water --page H-1 --dataOrigin manual --verification verified

npx tsx --env-file=.env scripts/kb-ingest.ts --file kb-sources/synthetic-rag/hub/maize_drainage.md --scope hub --docKey synthetic:maize:drainage-policy --docType practice --crop maize --season rabi --source "Synthetic National Evaluation Corpus" --url https://synthetic.invalid/hub/maize-drainage --page H-2 --dataOrigin manual --verification verified

npx tsx --env-file=.env scripts/kb-ingest.ts --file kb-sources/synthetic-rag/hub/mustard_storage.md --scope hub --docKey synthetic:mustard:storage-policy --docType advisory --crop mustard --season rabi --source "Synthetic National Evaluation Corpus" --url https://synthetic.invalid/hub/mustard-storage --page H-3 --dataOrigin manual --verification verified

npx tsx --env-file=.env scripts/kb-ingest.ts --file kb-sources/synthetic-rag/hub/potato_late_blight.md --scope hub --docKey synthetic:potato:late-blight-policy --docType disease --crop potato --season rabi --source "Synthetic National Evaluation Corpus" --url https://synthetic.invalid/hub/potato-blight --page H-4 --dataOrigin manual --verification verified
```

## Ingest the verified district documents

```bash
npx tsx --env-file=.env scripts/kb-ingest.ts --file kb-sources/synthetic-rag/bogura/rice_t_aman_water.md --scope tenant --tenant dist-bogura --docKey synthetic:rice_t_aman:water-policy --docType practice --crop rice_t_aman --season kharif2_aman --source "Synthetic Bogura Evaluation Corpus" --url https://synthetic.invalid/bogura/rice-water --page B-1 --dataOrigin manual --verification verified

npx tsx --env-file=.env scripts/kb-ingest.ts --file kb-sources/synthetic-rag/bogura/potato_late_blight.md --scope tenant --tenant dist-bogura --docKey synthetic:potato:late-blight-policy --docType disease --crop potato --season rabi --source "Synthetic Bogura Evaluation Corpus" --url https://synthetic.invalid/bogura/potato-blight --page B-2 --dataOrigin manual --verification verified

npx tsx --env-file=.env scripts/kb-ingest.ts --file kb-sources/synthetic-rag/gazipur/maize_drainage.md --scope tenant --tenant dist-gazipur --docKey synthetic:maize:drainage-policy --docType practice --crop maize --season rabi --source "Synthetic Gazipur Evaluation Corpus" --url https://synthetic.invalid/gazipur/maize-drainage --page G-1 --dataOrigin manual --verification verified

npx tsx --env-file=.env scripts/kb-ingest.ts --file kb-sources/synthetic-rag/gazipur/tomato_humidity.md --scope tenant --tenant dist-gazipur --docKey synthetic:gazipur:tomato:humidity-watch --docType advisory --crop tomato --season rabi --source "Synthetic Gazipur Evaluation Corpus" --url https://synthetic.invalid/gazipur/tomato-humidity --page G-2 --dataOrigin manual --verification verified

npx tsx --env-file=.env scripts/kb-ingest.ts --file kb-sources/synthetic-rag/mymensingh/mustard_storage.md --scope tenant --tenant dist-mymensingh --docKey synthetic:mustard:storage-policy --docType advisory --crop mustard --season rabi --source "Synthetic Mymensingh Evaluation Corpus" --url https://synthetic.invalid/mymensingh/mustard-storage --page M-1 --dataOrigin manual --verification verified

npx tsx --env-file=.env scripts/kb-ingest.ts --file kb-sources/synthetic-rag/mymensingh/rice_t_aman_scouting.md --scope tenant --tenant dist-mymensingh --docKey synthetic:mymensingh:rice_t_aman:scouting --docType pest --crop rice_t_aman --season kharif2_aman --source "Synthetic Mymensingh Evaluation Corpus" --url https://synthetic.invalid/mymensingh/aman-scouting --page M-2 --dataOrigin manual --verification verified

npx tsx --env-file=.env scripts/kb-ingest.ts --file kb-sources/synthetic-rag/kushtia/lentil_scouting.md --scope tenant --tenant dist-kushtia --docKey synthetic:kushtia:lentil:scouting --docType pest --crop lentil --season rabi --source "Synthetic Kushtia Evaluation Corpus" --url https://synthetic.invalid/kushtia/lentil-scouting --page K-1 --dataOrigin manual --verification verified
```

Do not ingest `negative-controls/` into a normal demo corpus. Those documents are optional probes
for checking rejection of `mock` and `unverified` tenant chunks.
