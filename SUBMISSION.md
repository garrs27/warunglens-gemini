# Submission draft — Gemini New Year Virtual Hackathon

**Project:** WarungLens — snap a paper receipt, get a verified ledger.
**Repo:** https://github.com/garrs27/warunglens-gemini
**Live demo:** https://garrs27.github.io/warunglens-gemini/ (demo mode needs no key)

## What future do we want?
One where a small warung owner in Indonesia — running her shop on paper
notes — gets the same trustworthy books as a funded startup, from the one
action she already does: photographing the receipt.

## How it works
Gemini vision extracts structured JSON (store, date, line items, printed
total) with a prompt that forbids inventing unreadable prices. Deterministic
code then re-checks every line and the total; mismatches are flagged, never
silently trusted. One click exports a clean CSV ledger. The API key is
bring-your-own and kept in memory only — receipts never touch our servers.

## Demo video script (<2 min)
1. (0:00) "This is Bu Sari's warung. Her books are this notebook."
2. (0:15) Photo of a receipt → upload → Gemini extraction appears.
3. (0:45) Ledger table; point at the verification line — change the printed
   total in demo data, show the ⚠ mismatch flag.
4. (1:15) Download CSV, open it. "Books she can trust, from one photo."
5. (1:40) Repo + live demo URL on screen.

## Checklist before submit (deadline 11 Jan 2027 14:59 WIB)
- [ ] Application approved on Cerebral Valley (batch approval; details gated)
- [ ] Read gated event details + waiver; confirm submission format
- [ ] Real-photo test with a team Gemini key (not figterdisco/AI Pro)
- [ ] Record demo video, upload public
- [ ] Leader audit, then submit; record proof URL in garapan sub
