# 🛡️ PrivacyGuard

Find and redact personal data in any text — entirely in your browser.
Nothing you paste ever leaves your machine: there is no backend, no
analytics, and no network calls with your data.

**Live:** https://aamirabdkhan.github.io/privacy-guard/

## What it detects

**Indian IDs** — Aadhaar (Verhoeff-checksum validated), PAN, phone numbers,
IFSC codes, UPI IDs, Voter ID (EPIC), passport numbers.

**Universal** — emails, credit/debit cards (Luhn-validated), URLs, IPv4
addresses, labeled dates of birth.

Checksum-validated findings are marked **✓ validated**; format-only matches
are marked *pattern*.

## Features

- One-click **Redact all**, or toggle findings individually
- Two masking styles: `[TYPE REDACTED]` labels, or partial x-masking that
  keeps the last 4 digits of cards/phones/Aadhaar
- Dark/light theme, copy-to-clipboard

## Run locally

```bash
npm install
npm run dev
```

## Test

```bash
npm test
```

Detection logic lives in `src/detectors/` as pure TypeScript with unit
tests — no DOM required.
