<!--
docKey: synthetic:maize:drainage-policy
scope: tenant
tenant: dist-gazipur
district: Gazipur
crop: maize
season: rabi
docType: practice
source: Synthetic Gazipur Evaluation Corpus
url: https://synthetic.invalid/gazipur/maize-drainage
pages: G-1
data_origin: manual
verification_status: verified
retrieved_date: 2026-08-14
synthetic: true
-->

# Synthetic Gazipur maize drainage override

This is synthetic evaluation data, not real farming advice. For the `dist-gazipur` tenant, the
maize drainage rule is **GAZIPUR-MAIZE-DRAIN-31**. The fictional local checklist uses marker
**Gazipur Copper** and simulation checkpoint 31.

This document has the same policy key as the national maize drainage baseline. For Gazipur it must
replace **HUB-MAIZE-DRAIN-08**. Other districts must not retrieve this tenant document.

Bangla retrieval anchors: গাজীপুরের ভুট্টা, পানি নিষ্কাশন, জলাবদ্ধতা। Banglish anchors:
Gazipur bhutta, drainage, pani nishkashon.

## Synthetic Gazipur field notes

| Field clue | Fixture meaning | Retrieval hint |
|---|---|---|
| low-lying plot | water lingers longer | drainage-first response |
| intense rain | quick saturation | ask about outlets and slope |
| young maize stand | roots are vulnerable | prioritize standing-water duration |
| hot humid spell | crop stress can stack | separate heat stress from drainage risk |

## Synthetic decision notes

- Gazipur maize questions should win with **GAZIPUR-MAIZE-DRAIN-31**.
- If the plot is waterlogged for 12 hours or more, the fixture treats that as a high-priority
  drainage warning.
- The answer should ask about field shape, blocked channels, and how soon water can leave the plot.

## Retrieval tests

- "গাজীপুরে ভুট্টা জমে থাকলে কী করব?"
- "Should Gazipur maize use the national drainage code?"
- "Compare Gazipur and hub maize drainage rules."
