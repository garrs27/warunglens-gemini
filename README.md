# WarungLens

**Snap a paper receipt. Get a ledger you can trust.**

Built for the Google DeepMind × Cerebral Valley New Year Virtual Hackathon
(Dec 31, 2026 – Jan 10, 2027): *build something with Gemini that benefits humanity.*

## The problem
Indonesia has millions of small warung shops. Their books are paper notes:
unreadable handwriting, arithmetic slips, stock bought and forgotten.
Existing POS/accounting apps assume typed input, a subscription, and a
smartphone workflow the owner doesn't have. The photo is the workflow they
already have — everyone photographs receipts.

## What it does
1. Upload a photo of a receipt or price board.
2. **Gemini (vision)** extracts structured JSON: store, date, currency,
   line items (name / qty / unit price), printed total. The prompt forbids
   inventing unreadable prices.
3. **Deterministic code re-checks the math** — computed total vs printed
   total, suspicious lines flagged. The model reads; code verifies. A
   mismatch is surfaced, never silently trusted.
4. Export a clean CSV ledger that opens anywhere.

## Try it
- **Demo mode (no key):** open `index.html`, click *Load sample receipt* —
  ledger math, flags and CSV work instantly.
- **Real photo:** paste your own Gemini API key (kept in memory only, sent
  only to Google), pick a photo, click *Extract with Gemini*.
  Model name is configurable (default `gemini-2.5-flash`).

```bash
node test.mjs   # ALL-TESTS-PASS — ledger math, mismatch flags, CSV, parsing
```

Static site, zero dependencies, zero build step. Deployable to GitHub Pages
as-is.

## Design choices
- **BYOK, in-memory only** — no server, no key storage, no account. A warung
  owner's receipts never touch our infrastructure.
- **Verification layer** — LLMs misread digits; the printed-vs-computed
  check catches exactly the errors that cost a small shop money.
- **Honest extraction** — unreadable → null, never a hallucinated price.

## Roadmap
Multi-receipt stock book, price-change alerts across photos, Bahasa
Indonesia voice summary for owners who prefer listening to reading.

MIT licensed.
