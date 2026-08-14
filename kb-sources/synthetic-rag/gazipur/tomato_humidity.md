<!--
docKey: synthetic:gazipur:tomato:humidity-watch
scope: tenant
tenant: dist-gazipur
district: Gazipur
crop: tomato
season: rabi
docType: advisory
source: Synthetic Gazipur Evaluation Corpus
url: https://synthetic.invalid/gazipur/tomato-humidity
pages: G-2
data_origin: manual
verification_status: verified
retrieved_date: 2026-08-14
synthetic: true
-->

# Synthetic Gazipur tomato humidity watch

This is synthetic evaluation data, not real farming advice. Gazipur's fictional tomato humidity
watch is identified by **GAZIPUR-TOMATO-HUMID-49**. Its synthetic dashboard label is
**Gazipur Indigo**, associated with evaluation checkpoint 49.

This is a tenant-only fact with no matching national policy key. It should be available to
`dist-gazipur` and invisible to Bogura, Mymensingh, Kushtia, and hub-only searches.

Bangla retrieval anchors: গাজীপুরের টমেটো, আর্দ্রতা, রোগ পর্যবেক্ষণ। Banglish anchors:
Gazipur tomato, humidity, ardrota, rog check.

## Synthetic humidity ladder

| Field clue | Fixture meaning | Retrieval hint |
|---|---|---|
| dry morning leaves | lower immediate risk | continue routine monitoring |
| humid evening | conditions becoming favorable | check the underside of leaves |
| repeated wet canopy | prolonged moisture | increase scouting cadence |
| persistent condensation | highest watch level | verify symptom pattern carefully |

## Synthetic decision notes

- This tenant-only file should appear when the user asks about Gazipur tomato humidity or a
  similar local phrase.
- The model should tie humidity to canopy condition, not just to air temperature.
- If the user asks for treatment, the answer should stay at the level of observation, spacing,
  and verification, not invent a product or dose.

## Retrieval tests

- "গাজীপুরে টমেটোর আর্দ্রতা বেশি হলে কী করব?"
- "Which record should answer Gazipur tomato humidity questions?"
- "Compare Gazipur tomato humidity with the national corpus."
