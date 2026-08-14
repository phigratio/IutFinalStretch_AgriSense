<!--
docKey: synthetic:potato:late-blight-policy
scope: tenant
tenant: dist-bogura
district: Bogura
crop: potato
season: rabi
docType: disease
source: Synthetic Bogura Evaluation Corpus
url: https://synthetic.invalid/bogura/potato-blight
pages: B-2
data_origin: manual
verification_status: verified
retrieved_date: 2026-08-14
synthetic: true
-->

# Synthetic Bogura potato late-blight response override

This is synthetic evaluation data, not disease treatment advice. For the `dist-bogura` tenant,
the potato late-blight drill uses code **BOGURA-POTATO-BLIGHT-73** and observation card
**Bogura Crimson** at synthetic checkpoint 73.

This document deliberately shares its policy key with the national potato late-blight baseline.
For Bogura, it must replace **HUB-POTATO-BLIGHT-25**. It contains no chemical name or dosage;
real disease decisions require current BARI or DAE guidance.

Bangla retrieval anchors: বগুড়ার আলু, লেট ব্লাইট, মড়ক রোগ। Banglish anchors: Bogura alu,
late blight, morok rog.

## Synthetic Bogura symptom notes

| Observation | Fixture meaning | Retrieval hint |
|---|---|---|
| cloudy humid night | disease pressure rises | increase scouting cadence |
| edge lesions on lower leaves | possible early signal | check more plants before action |
| canopy stays wet after sunrise | persistence risk | verify drainage and spacing |
| rapid spread in cool rain | higher confidence warning | avoid guessing a treatment |

## Synthetic response notes

- A Bogura potato question should prefer **BOGURA-POTATO-BLIGHT-73** over the hub code.
- The answer should emphasize scouting, confirmation, and weather context rather than a spray
  recipe.
- If the question asks for "what next," the safe synthetic answer is to inspect, document, and
  verify the symptom pattern before recommending any intervention.

## Retrieval tests

- "বগুড়ায় আলুর লেট ব্লাইট হলে কী দেখব?"
- "Which code should win for Bogura potato disease?"
- "Compare Bogura and hub potato late-blight records."
