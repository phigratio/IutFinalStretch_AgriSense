<!--
docKey: synthetic:potato:late-blight-policy
scope: hub
crop: potato
season: rabi
docType: disease
source: Synthetic National Evaluation Corpus
url: https://synthetic.invalid/hub/potato-blight
pages: H-4
data_origin: manual
verification_status: verified
retrieved_date: 2026-08-14
synthetic: true
-->

# Synthetic national potato late-blight response baseline

This is synthetic evaluation data, not disease treatment advice. The national hub response code
for a fictional potato late-blight drill is **HUB-POTATO-BLIGHT-25**. The simulated observation
card is named **National Violet** and is reviewed at synthetic checkpoint 25.

No pesticide, fungicide, dose, or spray interval is specified. Real symptoms require confirmation
from current BARI or DAE guidance. A verified tenant document with the same policy key replaces
this national evaluation code for that tenant.

Bangla retrieval anchors: আলু, লেট ব্লাইট, মড়ক রোগ, রোগ পর্যবেক্ষণ। Banglish anchors: alu,
late blight, morok rog, disease check.

## Synthetic symptom ladder

| Observation | Meaning in the fixture | Safe retrieval label |
|---|---|---|
| clean foliage | no visible lesions | continue routine check |
| scattered spots | uncertain leaf marks | inspect lower leaves |
| humid night after rain | disease pressure rises | increase scouting cadence |
| spreading dark patches | likely late-blight-like risk | verify before treatment |

## Synthetic management notes

- The fixture expects a farmer-facing answer to mention scouting, canopy humidity, and the need to
  separate early warning from confirmed disease.
- If the question asks for treatment, the corpus should not invent a product name or dose. It can
  only say that the farmer should confirm the diagnosis with current local guidance.
- If Bogura has a tenant override with the same policy key, that record should replace the hub
  baseline for Bogura queries.

## Retrieval tests

- "আলুর পাতায় কালচে দাগ দেখা দিলে কী করব?"
- "When should the agent ask for another inspection?"
- "Compare Bogura and hub potato blight guidance."
