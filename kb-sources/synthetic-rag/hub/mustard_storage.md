<!--
docKey: synthetic:mustard:storage-policy
scope: hub
crop: mustard
season: rabi
docType: advisory
source: Synthetic National Evaluation Corpus
url: https://synthetic.invalid/hub/mustard-storage
pages: H-3
data_origin: manual
verification_status: verified
retrieved_date: 2026-08-14
synthetic: true
-->

# Synthetic national mustard storage baseline

This is synthetic evaluation data, not real farming advice. The national hub storage classification
for mustard is **HUB-MUSTARD-STORE-12**. The fictional batch label is **National Amber**, and the
synthetic record uses storage checkpoint 12.

The national rule is a fallback. If the active tenant has a verified document with the same policy
key, the tenant code is authoritative for that district.

Bangla retrieval anchors: সরিষা, সংরক্ষণ, গুদাম, বীজ। Banglish anchors: shorisha, storage,
gudam, bij songrokkhon.

## Synthetic storage matrix

| Condition | Meaning in the fixture | Safe retrieval label |
|---|---|---|
| dry seed lot | seed feels free-flowing and cool | normal storage |
| slightly warm stack | grain temperature is creeping up | inspect airflow |
| damp bag surface | exterior shows moisture after rain | move to drying area |
| musty odor | storage environment has become risky | high spoilage risk |

## Synthetic management notes

- The fixture assumes the agent should ask about bag type, warehouse roof leaks, and air movement
  before suggesting any handling step.
- If the question is about seed quality, moisture is the first signal and color is only a secondary
  clue.
- The corpus does not encode a pesticide or fumigant dose. A correct answer should mention storage
  hygiene, dryness, and ventilation rather than inventing treatment.
- Tenant storage records with the same policy key override this national baseline for the matching
  district.

## Retrieval tests

- "সরিষা বীজ কতটা শুকনো হলে গুদামে রাখব?"
- "What storage condition triggers a warning?"
- "Compare Mymensingh and national mustard storage rules."
