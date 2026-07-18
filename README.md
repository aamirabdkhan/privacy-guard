# PrivacyGuard

Find and redact personal data in any text, entirely in your browser. Nothing
you paste leaves your machine: the app has no backend and makes no network
requests with your data.

Live at https://aamirabdkhan.github.io/privacy-guard/

## What it detects

Indian IDs: Aadhaar (checked against the Verhoeff checksum), PAN, phone
numbers, IFSC codes, UPI IDs, Voter ID (EPIC), and passport numbers.

Universal formats: email addresses, credit and debit cards (Luhn checked),
URLs, IPv4 addresses, and labeled dates of birth.

Findings that pass a checksum get a "validated" badge, while plain regex
matches are labeled "pattern", so you know how much weight to give each one.

## Features

- Redact everything in one click, or toggle findings one by one
- Two masking styles: `[TYPE REDACTED]` labels, or x-masking that keeps the
  last 4 digits of cards, phones, and Aadhaar numbers
- Dark and light themes, plus a copy button for the cleaned text

## Run locally

```bash
npm install
npm run dev
```

## Test

```bash
npm test
```

The detection logic is plain TypeScript in `src/detectors/`, with unit tests
that run without a DOM.
