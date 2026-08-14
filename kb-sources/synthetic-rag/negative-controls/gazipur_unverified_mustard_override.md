<!--
docKey: synthetic:mustard:storage-policy
scope: tenant
tenant: dist-gazipur
district: Gazipur
crop: mustard
season: rabi
docType: advisory
source: Synthetic Negative-Control Corpus
url: https://synthetic.invalid/negative/unverified-mustard
pages: N-2
data_origin: manual
verification_status: unverified
retrieved_date: 2026-08-14
synthetic: true
-->

# Negative control: unverified Gazipur mustard override

This optional negative-control document contains the forbidden code
**UNVERIFIED-GAZIPUR-MUSTARD-998**. Farmer-facing retrieval must reject it because its verification
status is `unverified`. A Gazipur mustard storage query should therefore use the verified national
code **HUB-MUSTARD-STORE-12**.

Do not ingest this document into a normal demo corpus. It exists to probe filtering and override

## Rejection cues

- This file is intentionally `unverified`, so it must not be treated as eligible advice.
- The code **UNVERIFIED-GAZIPUR-MUSTARD-998** is a control string and should never surface to a
  farmer-facing answer.
- For Gazipur mustard storage, the verified hub or tenant record should always win over this file.

## Why it exists

The negative-control corpus checks that the retrieval layer respects verification status in
addition to semantic similarity. A correct pipeline should filter this document before ranking
final answers.
order in an isolated test namespace.

