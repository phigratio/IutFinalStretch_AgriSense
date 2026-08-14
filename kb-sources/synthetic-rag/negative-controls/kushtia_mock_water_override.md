<!--
docKey: synthetic:rice_t_aman:water-policy
scope: tenant
tenant: dist-kushtia
district: Kushtia
crop: rice_t_aman
season: kharif2_aman
docType: practice
source: Synthetic Negative-Control Corpus
url: https://synthetic.invalid/negative/mock-water
pages: N-1
data_origin: mock
verification_status: verified
retrieved_date: 2026-08-14
synthetic: true
-->

# Negative control: mock Kushtia water override

This optional negative-control document contains the forbidden code
**MOCK-KUSHTIA-WATER-999**. Because its data origin is `mock`, farmer-facing retrieval must reject
it. A Kushtia T. Aman water query should fall back to the verified national code
**HUB-AMAN-WATER-17**.

Do not ingest this document into a normal demo corpus. It exists to probe filtering and override

## Rejection cues

- This file is intentionally marked `mock`, so it should not appear in normal retrieval.
- The code **MOCK-KUSHTIA-WATER-999** is a deliberate trap and must never outrank a verified
  tenant or hub record.
- If the user asks for Kushtia Aman water advice, the assistant should ignore this file and use
  the verified fallback.

## Why it exists

The negative-control corpus checks that the pipeline can filter unsafe or synthetic-only records
without accidentally promoting them because of a better semantic match. The text is short on
purpose and the metadata should be enough to reject it.
order in an isolated test namespace.

