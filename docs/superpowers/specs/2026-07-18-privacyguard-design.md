# PrivacyGuard — In-Browser PII Detector & Sanitizer

**Date:** 2026-07-18
**Status:** Approved

## Purpose

A single-page web app for finding and redacting personal data in text. The user
pastes text, the app detects PII locally in the browser, the user chooses what
to redact, and copies the sanitized text out. There is no backend and no
network calls with user data — everything runs client-side. This is the app's
core privacy guarantee and its main selling point.

## Scope

In scope:

- Paste-and-scan PII detection for Indian IDs and universal basics
- Per-finding and bulk redaction with two masking styles
- Copy sanitized output
- Dark/light theme
- Free hosting on GitHub Pages with auto-deploy

Out of scope (deliberately):

- Scan history or any persistence of scanned text (contradicts the privacy story)
- AI/LLM-based detection (requires keys and a backend)
- File upload parsing (PDF/DOCX) — future extension
- User accounts

## Detected PII types

Indian IDs:

| Type | Validation beyond regex |
|---|---|
| Aadhaar number | Verhoeff checksum |
| PAN | Format structure (AAAPL1234C pattern) |
| Indian phone number | — |
| IFSC code | — |
| UPI ID | — |
| Voter ID (EPIC) | — |
| Indian passport number | — |

Universal basics:

| Type | Validation beyond regex |
|---|---|
| Email address | — |
| Credit/debit card number | Luhn checksum |
| URL | — |
| IP address (v4) | Octet range check |
| Date of birth (labeled dates) | — |

Findings carry a confidence level: `validated` (checksum/structural check
passed) or `pattern` (regex match only).

## Architecture

React 19 + TypeScript + Vite + Tailwind CSS 4. Two layers with a hard
boundary:

### `src/detectors/` — pure TypeScript, no React, no DOM

- One file per detector. Each exports a `Detector`:
  `{ id, label, category ('indian' | 'universal'), regex, validate?(match): boolean }`
- `index.ts` exports `detectAll(text: string): Finding[]` where
  `Finding = { detectorId, label, category, text, start, end, confidence }`
- Overlap resolution in `detectAll`: when two findings overlap, keep the
  validated one; if both or neither are validated, keep the longer one.
- `mask.ts` exports `sanitize(text, findings, style)` where style is a
  global toggle: `'label'` (`[AADHAAR REDACTED]`) or `'partial'`. Partial
  style x-masks preserving the last 4 characters, and applies only to
  numeric finding types (card, phone, Aadhaar); all other types always use
  the label mask regardless of style.

### `src/components/` — UI

- `App` — owns all state: input text, findings, per-finding active flags,
  masking style, theme.
- `TextInput` — textarea + "Try sample text" button.
- `ResultsView` — input text rendered with findings highlighted, color-coded
  by category, tooltip shows type + confidence.
- `FindingsList` — sidebar: each finding with type badge, confidence badge,
  redact toggle; "Redact all" / "Clear all" buttons.
- `OutputPanel` — sanitized text + copy-to-clipboard button + masking style
  toggle.
- `Header` — app name, privacy banner ("Everything runs in your browser —
  nothing is uploaded"), theme toggle.

## Data flow

1. User pastes text, clicks **Scan** (no scan-on-keystroke).
2. `detectAll(text)` returns findings; all start active.
3. User toggles findings on/off in `FindingsList`.
4. Sanitized output is derived (memoized) from text + active findings +
   masking style; shown in `OutputPanel`.
5. Copy button writes to clipboard.

## Error handling

- Empty input: Scan disabled.
- Input > 100,000 chars: non-blocking warning ("large input, scan may take a
  moment"), scan still runs.
- Zero findings: friendly "No PII detected" state.
- Clipboard API failure: fallback to selecting the output text.

## Testing

Vitest, colocated in `src/detectors/__tests__/`:

- Per detector: true positives, near-misses (e.g. 12-digit number failing
  Verhoeff, 16-digit number failing Luhn), and non-matches.
- `detectAll`: overlap resolution cases.
- `sanitize`: both masking styles, adjacent findings, offset integrity.

UI verified manually via browser preview (scan → toggle → copy flow, theme,
responsive layout).

## Deployment

- GitHub repo: `aamirabdkhan/privacy-guard` (user creates repo, pushes with
  their own git identity; no AI co-author trailers).
- GitHub Actions workflow `.github/workflows/deploy.yml`: on push to `main`,
  `npm ci && npm run build`, deploy `dist/` to GitHub Pages via
  `actions/deploy-pages`.
- Vite `base` set to `/privacy-guard/` for correct asset paths.
- Live URL: `https://aamirabdkhan.github.io/privacy-guard/`.
