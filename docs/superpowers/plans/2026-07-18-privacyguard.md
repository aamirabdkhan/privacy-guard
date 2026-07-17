# PrivacyGuard Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A single-page in-browser PII detector & sanitizer (Indian IDs + universal basics), deployed to GitHub Pages.

**Architecture:** Two hard layers: `src/detectors/` is pure TypeScript (no React/DOM) exposing `detectAll` and `sanitize`; `src/components/` is the React UI. State lives in `App`. Scan on button click only; sanitized output derived from text + active findings + masking style.

**Tech Stack:** React 19, TypeScript, Vite 6, Tailwind CSS 4 (`@tailwindcss/vite`), Vitest.

## Global Constraints

- All commits authored as `aamirabdkhan <aamirabdkpc@gmail.com>` (already set in repo-local git config). NO AI co-author trailers on any commit.
- No network calls with user data anywhere. No backend. No analytics.
- Vite `base` must be `/privacy-guard/` (GitHub Pages project site).
- Finding confidence values: exactly `'validated' | 'pattern'`.
- Masking styles: exactly `'label' | 'partial'`; partial applies only to detector ids `card`, `phone-in`, `aadhaar`; all other types always get label mask.
- Detectors with a `validate` function DISCARD matches that fail validation (they are not reported as `pattern`).

---

### Task 1: Project scaffold

**Files:**
- Create: `package.json`, `vite.config.ts`, `tsconfig.json`, `index.html`, `src/main.tsx`, `src/App.tsx`, `src/index.css`, `.gitignore`

**Interfaces:**
- Produces: working `npm run dev`, `npm run build`, `npm test` commands; `@/` alias → `src/`.

- [ ] **Step 1: Write config files**

`package.json`:
```json
{
  "name": "privacy-guard",
  "private": true,
  "version": "1.0.0",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "tsc --noEmit && vite build",
    "preview": "vite preview",
    "test": "vitest run",
    "test:watch": "vitest"
  },
  "dependencies": {
    "react": "^19.0.0",
    "react-dom": "^19.0.0"
  },
  "devDependencies": {
    "@tailwindcss/vite": "^4.1.14",
    "@types/react": "^19.0.0",
    "@types/react-dom": "^19.0.0",
    "@vitejs/plugin-react": "^5.0.4",
    "tailwindcss": "^4.1.14",
    "typescript": "~5.8.2",
    "vite": "^6.2.0",
    "vitest": "^3.0.0"
  }
}
```

`vite.config.ts`:
```ts
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { defineConfig } from 'vite';

export default defineConfig({
  base: '/privacy-guard/',
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: { '@': path.resolve(__dirname, './src') },
  },
});
```

`tsconfig.json`:
```json
{
  "compilerOptions": {
    "target": "ES2022",
    "lib": ["ES2022", "DOM", "DOM.Iterable"],
    "module": "ESNext",
    "moduleResolution": "bundler",
    "jsx": "react-jsx",
    "strict": true,
    "noUnusedLocals": true,
    "skipLibCheck": true,
    "types": ["vite/client"],
    "baseUrl": ".",
    "paths": { "@/*": ["src/*"] }
  },
  "include": ["src", "vite.config.ts"]
}
```

`index.html`:
```html
<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>PrivacyGuard — find & redact personal data, locally</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
```

`src/index.css`:
```css
@import "tailwindcss";

@custom-variant dark (&:where(.dark, .dark *));
```

`src/main.tsx`:
```tsx
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
```

`src/App.tsx` (placeholder for now):
```tsx
export default function App() {
  return <h1 className="text-2xl font-bold p-8">PrivacyGuard</h1>;
}
```

`.gitignore`:
```
node_modules/
dist/
*.log
.DS_Store
.env*
```

- [ ] **Step 2: Install and verify build**

Run: `npm install && npm run build`
Expected: build succeeds, `dist/` created.

- [ ] **Step 3: Commit**

```bash
git add -A
git commit -m "chore: scaffold Vite + React + TypeScript + Tailwind project"
```

---

### Task 2: Detector core — types, detectAll, overlap resolution

**Files:**
- Create: `src/detectors/types.ts`, `src/detectors/index.ts`
- Test: `src/detectors/__tests__/detectAll.test.ts`

**Interfaces:**
- Produces:
  - `type Category = 'indian' | 'universal'`
  - `type Confidence = 'validated' | 'pattern'`
  - `interface Detector { id: string; label: string; category: Category; regex: RegExp; validate?: (match: string) => boolean }`
  - `interface Finding { detectorId: string; label: string; category: Category; text: string; start: number; end: number; confidence: Confidence }`
  - `detectAll(text: string, detectors?: Detector[]): Finding[]` — sorted by `start`, overlaps resolved (validated beats pattern; tie → longer wins).

- [ ] **Step 1: Write types**

`src/detectors/types.ts`:
```ts
export type Category = 'indian' | 'universal';
export type Confidence = 'validated' | 'pattern';

export interface Detector {
  id: string;
  label: string;
  category: Category;
  regex: RegExp;
  validate?: (match: string) => boolean;
}

export interface Finding {
  detectorId: string;
  label: string;
  category: Category;
  text: string;
  start: number;
  end: number;
  confidence: Confidence;
}
```

- [ ] **Step 2: Write failing tests**

`src/detectors/__tests__/detectAll.test.ts`:
```ts
import { describe, expect, it } from 'vitest';
import { detectAll } from '../index';
import type { Detector } from '../types';

const digits: Detector = {
  id: 'digits',
  label: 'Digits',
  category: 'universal',
  regex: /\d+/g,
};

const evenDigits: Detector = {
  id: 'even',
  label: 'Even digits',
  category: 'universal',
  regex: /\d+/g,
  validate: (m) => Number(m) % 2 === 0,
};

describe('detectAll', () => {
  it('returns findings with correct offsets', () => {
    const findings = detectAll('abc 123 def', [digits]);
    expect(findings).toHaveLength(1);
    expect(findings[0]).toMatchObject({
      detectorId: 'digits',
      text: '123',
      start: 4,
      end: 7,
      confidence: 'pattern',
    });
  });

  it('discards matches that fail validate', () => {
    const findings = detectAll('121', [evenDigits]);
    expect(findings).toHaveLength(0);
  });

  it('marks passing validate as validated', () => {
    const findings = detectAll('122', [evenDigits]);
    expect(findings[0].confidence).toBe('validated');
  });

  it('resolves overlap: validated beats pattern', () => {
    const findings = detectAll('122', [digits, evenDigits]);
    expect(findings).toHaveLength(1);
    expect(findings[0].detectorId).toBe('even');
  });

  it('resolves overlap: longer wins on tie', () => {
    const short: Detector = { id: 's', label: 's', category: 'universal', regex: /12/g };
    const long: Detector = { id: 'l', label: 'l', category: 'universal', regex: /123/g };
    const findings = detectAll('123', [short, long]);
    expect(findings).toHaveLength(1);
    expect(findings[0].detectorId).toBe('l');
  });

  it('returns findings sorted by start', () => {
    const findings = detectAll('9 a 8 b 7', [digits]);
    expect(findings.map((f) => f.start)).toEqual([0, 4, 8]);
  });
});
```

- [ ] **Step 3: Run tests to verify failure**

Run: `npx vitest run src/detectors/__tests__/detectAll.test.ts`
Expected: FAIL (cannot resolve `../index`).

- [ ] **Step 4: Implement**

`src/detectors/index.ts`:
```ts
import type { Detector, Finding } from './types';

export type { Category, Confidence, Detector, Finding } from './types';

function overlaps(a: Finding, b: Finding): boolean {
  return a.start < b.end && b.start < a.end;
}

function beats(a: Finding, b: Finding): boolean {
  if (a.confidence !== b.confidence) return a.confidence === 'validated';
  return a.end - a.start > b.end - b.start;
}

export function detectAll(text: string, detectors: Detector[] = allDetectors): Finding[] {
  const raw: Finding[] = [];
  for (const d of detectors) {
    for (const m of text.matchAll(d.regex)) {
      const matched = m[0];
      if (d.validate && !d.validate(matched)) continue;
      raw.push({
        detectorId: d.id,
        label: d.label,
        category: d.category,
        text: matched,
        start: m.index,
        end: m.index + matched.length,
        confidence: d.validate ? 'validated' : 'pattern',
      });
    }
  }
  const kept: Finding[] = [];
  for (const f of raw) {
    const rivalIdx = kept.findIndex((k) => overlaps(f, k));
    if (rivalIdx === -1) {
      kept.push(f);
    } else if (beats(f, kept[rivalIdx])) {
      kept[rivalIdx] = f;
    }
  }
  return kept.sort((a, b) => a.start - b.start);
}

// Populated by detector tasks; imported here to keep detectAll's default useful.
import { universalDetectors } from './universal';
import { indianDetectors } from './indian';

export const allDetectors: Detector[] = [...indianDetectors, ...universalDetectors];
```

NOTE: `./universal` and `./indian` don't exist until Tasks 3–4. For THIS task, create both as stubs so tests compile:

`src/detectors/universal.ts`:
```ts
import type { Detector } from './types';
export const universalDetectors: Detector[] = [];
```

`src/detectors/indian.ts`:
```ts
import type { Detector } from './types';
export const indianDetectors: Detector[] = [];
```

- [ ] **Step 5: Run tests to verify pass**

Run: `npx vitest run src/detectors/__tests__/detectAll.test.ts`
Expected: 6 tests PASS.

- [ ] **Step 6: Commit**

```bash
git add src/detectors
git commit -m "feat: detector core with overlap resolution"
```

---

### Task 3: Universal detectors (email, card/Luhn, URL, IP, DOB)

**Files:**
- Modify: `src/detectors/universal.ts` (replace stub)
- Test: `src/detectors/__tests__/universal.test.ts`

**Interfaces:**
- Consumes: `Detector` from `./types`.
- Produces: `universalDetectors: Detector[]` with ids `email`, `card`, `url`, `ip`, `dob`; `luhn(digits: string): boolean` exported for tests.

- [ ] **Step 1: Write failing tests**

`src/detectors/__tests__/universal.test.ts`:
```ts
import { describe, expect, it } from 'vitest';
import { detectAll } from '../index';
import { universalDetectors, luhn } from '../universal';

const ids = (text: string) => detectAll(text, universalDetectors).map((f) => f.detectorId);

describe('email', () => {
  it('detects an email', () => {
    expect(ids('contact me at jane.doe@example.co.in please')).toContain('email');
  });
  it('ignores plain words', () => {
    expect(ids('hello world at nothing')).toHaveLength(0);
  });
});

describe('card (Luhn)', () => {
  it('luhn accepts a valid number', () => {
    expect(luhn('4532015112830366')).toBe(true);
  });
  it('luhn rejects an invalid number', () => {
    expect(luhn('4532015112830367')).toBe(false);
  });
  it('detects a valid card with spaces', () => {
    const f = detectAll('card: 4532 0151 1283 0366 ok', universalDetectors);
    expect(f.some((x) => x.detectorId === 'card' && x.confidence === 'validated')).toBe(true);
  });
  it('discards a 16-digit number failing Luhn', () => {
    expect(ids('num 4532015112830367 end')).not.toContain('card');
  });
});

describe('url', () => {
  it('detects https URLs', () => {
    expect(ids('see https://example.com/a?b=1 now')).toContain('url');
  });
});

describe('ip', () => {
  it('detects a valid IPv4', () => {
    expect(ids('server 192.168.1.10 up')).toContain('ip');
  });
  it('discards out-of-range octets', () => {
    expect(ids('v 999.999.999.999 x')).not.toContain('ip');
  });
});

describe('dob', () => {
  it('detects labeled dates', () => {
    expect(ids('DOB: 12/04/1998')).toContain('dob');
    expect(ids('date of birth 1998-04-12')).toContain('dob');
  });
  it('ignores unlabeled dates', () => {
    expect(ids('meeting on 12/04/2025')).not.toContain('dob');
  });
});
```

- [ ] **Step 2: Run tests to verify failure**

Run: `npx vitest run src/detectors/__tests__/universal.test.ts`
Expected: FAIL (`luhn` not exported; detectors empty).

- [ ] **Step 3: Implement**

`src/detectors/universal.ts` (full replacement):
```ts
import type { Detector } from './types';

export function luhn(digits: string): boolean {
  let sum = 0;
  let double = false;
  for (let i = digits.length - 1; i >= 0; i--) {
    let d = digits.charCodeAt(i) - 48;
    if (double) {
      d *= 2;
      if (d > 9) d -= 9;
    }
    sum += d;
    double = !double;
  }
  return sum % 10 === 0;
}

export const universalDetectors: Detector[] = [
  {
    id: 'email',
    label: 'Email address',
    category: 'universal',
    regex: /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g,
  },
  {
    id: 'card',
    label: 'Card number',
    category: 'universal',
    regex: /\b(?:\d[ -]?){12,18}\d\b/g,
    validate: (m) => {
      const digits = m.replace(/[ -]/g, '');
      return digits.length >= 13 && digits.length <= 19 && luhn(digits);
    },
  },
  {
    id: 'url',
    label: 'URL',
    category: 'universal',
    regex: /https?:\/\/[^\s<>"')]+/g,
  },
  {
    id: 'ip',
    label: 'IP address',
    category: 'universal',
    regex: /\b(?:\d{1,3}\.){3}\d{1,3}\b/g,
    validate: (m) => m.split('.').every((o) => Number(o) <= 255),
  },
  {
    id: 'dob',
    label: 'Date of birth',
    category: 'universal',
    regex: /\b(?:dob|date of birth|born(?: on)?)[:\s]+\d{1,4}[/\-.]\d{1,2}[/\-.]\d{1,4}\b/gi,
  },
];
```

- [ ] **Step 4: Run all detector tests**

Run: `npx vitest run src/detectors`
Expected: all PASS (Task 2 tests must still pass).

- [ ] **Step 5: Commit**

```bash
git add src/detectors
git commit -m "feat: universal detectors (email, card, url, ip, dob)"
```

---

### Task 4: Indian detectors (Aadhaar/Verhoeff, PAN, phone, IFSC, UPI, Voter ID, passport)

**Files:**
- Modify: `src/detectors/indian.ts` (replace stub)
- Test: `src/detectors/__tests__/indian.test.ts`

**Interfaces:**
- Consumes: `Detector` from `./types`.
- Produces: `indianDetectors: Detector[]` with ids `aadhaar`, `pan`, `phone-in`, `ifsc`, `upi`, `voter-id`, `passport-in`; `verhoeff(digits: string): boolean` exported for tests.

- [ ] **Step 1: Write failing tests**

`src/detectors/__tests__/indian.test.ts`:
```ts
import { describe, expect, it } from 'vitest';
import { detectAll } from '../index';
import { indianDetectors, verhoeff } from '../indian';

const ids = (text: string) => detectAll(text, indianDetectors).map((f) => f.detectorId);

describe('verhoeff', () => {
  it('accepts a valid checksum', () => {
    // 999999990019 is a documented valid Verhoeff test number
    expect(verhoeff('999999990019')).toBe(true);
  });
  it('rejects an invalid checksum', () => {
    expect(verhoeff('999999990018')).toBe(false);
  });
});

describe('aadhaar', () => {
  it('discards 12-digit numbers failing Verhoeff', () => {
    expect(ids('aadhaar 234567890123 x')).not.toContain('aadhaar');
  });
  it('detects valid aadhaar with spaces as validated', () => {
    const f = detectAll('id 9999 9999 0019 end', indianDetectors);
    const a = f.find((x) => x.detectorId === 'aadhaar');
    expect(a?.confidence).toBe('validated');
  });
});

describe('pan', () => {
  it('detects a structurally valid PAN', () => {
    expect(ids('PAN: ABCPE1234F done')).toContain('pan');
  });
  it('discards wrong 4th letter', () => {
    expect(ids('code ABCZE1234F done')).not.toContain('pan');
  });
});

describe('phone-in', () => {
  it('detects +91 numbers', () => {
    expect(ids('call +91 98765 43210 now').includes('phone-in') ||
      ids('call +91-9876543210 now').includes('phone-in')).toBe(true);
  });
  it('detects bare 10-digit mobile', () => {
    expect(ids('num 9876543210 end')).toContain('phone-in');
  });
});

describe('ifsc', () => {
  it('detects IFSC codes', () => {
    expect(ids('bank SBIN0001234 branch')).toContain('ifsc');
  });
});

describe('upi', () => {
  it('detects UPI ids with known handles', () => {
    expect(ids('pay me at aamir@ybl thanks')).toContain('upi');
  });
  it('ignores emails (not a known handle)', () => {
    expect(ids('mail aamir@gmail.com thanks')).not.toContain('upi');
  });
});

describe('voter-id', () => {
  it('detects EPIC numbers', () => {
    expect(ids('voter ABC1234567 listed')).toContain('voter-id');
  });
});

describe('passport-in', () => {
  it('detects passport numbers', () => {
    expect(ids('passport M1234567 issued')).toContain('passport-in');
  });
});
```

- [ ] **Step 2: Run tests to verify failure**

Run: `npx vitest run src/detectors/__tests__/indian.test.ts`
Expected: FAIL (`verhoeff` not exported; detectors empty).

- [ ] **Step 3: Implement**

`src/detectors/indian.ts` (full replacement):
```ts
import type { Detector } from './types';

const d = [
  [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
  [1, 2, 3, 4, 0, 6, 7, 8, 9, 5],
  [2, 3, 4, 0, 1, 7, 8, 9, 5, 6],
  [3, 4, 0, 1, 2, 8, 9, 5, 6, 7],
  [4, 0, 1, 2, 3, 9, 5, 6, 7, 8],
  [5, 9, 8, 7, 6, 0, 4, 3, 2, 1],
  [6, 5, 9, 8, 7, 1, 0, 4, 3, 2],
  [7, 6, 5, 9, 8, 2, 1, 0, 4, 3],
  [8, 7, 6, 5, 9, 3, 2, 1, 0, 4],
  [9, 8, 7, 6, 5, 4, 3, 2, 1, 0],
];

const p = [
  [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
  [1, 5, 7, 6, 2, 8, 3, 0, 9, 4],
  [5, 8, 0, 3, 7, 9, 6, 1, 4, 2],
  [8, 9, 1, 6, 0, 4, 3, 5, 2, 7],
  [9, 4, 5, 3, 1, 2, 6, 8, 7, 0],
  [4, 2, 8, 6, 5, 7, 3, 9, 0, 1],
  [2, 7, 9, 3, 8, 0, 6, 4, 1, 5],
  [7, 0, 4, 6, 9, 1, 3, 2, 5, 8],
];

export function verhoeff(digits: string): boolean {
  let c = 0;
  const reversed = digits.split('').reverse();
  for (let i = 0; i < reversed.length; i++) {
    c = d[c][p[i % 8][Number(reversed[i])]];
  }
  return c === 0;
}

// PAN 4th char encodes holder type; these are the letters actually issued.
const PAN_TYPES = new Set(['A', 'B', 'C', 'F', 'G', 'H', 'L', 'J', 'P', 'T']);

const UPI_HANDLES =
  'upi|ybl|ibl|axl|apl|paytm|okhdfcbank|okicici|oksbi|okaxis|okbizaxis|yapl|ptyes|ptaxis|pthdfc|ptsbi';

export const indianDetectors: Detector[] = [
  {
    id: 'aadhaar',
    label: 'Aadhaar number',
    category: 'indian',
    regex: /\b[2-9]\d{3}[ -]?\d{4}[ -]?\d{4}\b/g,
    validate: (m) => verhoeff(m.replace(/[ -]/g, '')),
  },
  {
    id: 'pan',
    label: 'PAN',
    category: 'indian',
    regex: /\b[A-Z]{5}\d{4}[A-Z]\b/g,
    validate: (m) => PAN_TYPES.has(m[3]),
  },
  {
    id: 'phone-in',
    label: 'Indian phone number',
    category: 'indian',
    regex: /(?:\+91[ -]?)?[6-9]\d{4}[ -]?\d{5}\b/g,
  },
  {
    id: 'ifsc',
    label: 'IFSC code',
    category: 'indian',
    regex: /\b[A-Z]{4}0[A-Z0-9]{6}\b/g,
  },
  {
    id: 'upi',
    label: 'UPI ID',
    category: 'indian',
    regex: new RegExp(`\\b[\\w.-]{2,}@(?:${UPI_HANDLES})\\b`, 'g'),
  },
  {
    id: 'voter-id',
    label: 'Voter ID (EPIC)',
    category: 'indian',
    regex: /\b[A-Z]{3}\d{7}\b/g,
  },
  {
    id: 'passport-in',
    label: 'Indian passport number',
    category: 'indian',
    regex: /\b[A-PR-WY]\d{7}\b/g,
  },
];
```

NOTE for the Aadhaar test: `9999 9999 0019` strips to `999999990019`, which passes Verhoeff and starts with 9 (regex requires first digit 2–9). If the Verhoeff test vector fails, verify the tables against the standard Verhoeff d/p tables rather than changing the test number.

- [ ] **Step 4: Run all detector tests**

Run: `npx vitest run src/detectors`
Expected: all PASS. Watch specifically for `upi` vs `email` and `voter-id` vs `passport-in` interactions — `detectAll`'s overlap resolution handles cross-detector overlap when running `allDetectors`, but these tests run `indianDetectors` alone.

- [ ] **Step 5: Commit**

```bash
git add src/detectors
git commit -m "feat: Indian PII detectors (aadhaar, pan, phone, ifsc, upi, voter id, passport)"
```

---

### Task 5: Masking — sanitize()

**Files:**
- Create: `src/detectors/mask.ts`
- Test: `src/detectors/__tests__/mask.test.ts`

**Interfaces:**
- Consumes: `Finding` from `./types`.
- Produces:
  - `type MaskStyle = 'label' | 'partial'`
  - `sanitize(text: string, findings: Finding[], style: MaskStyle): string` — replaces each finding's range; label style → `[<LABEL, uppercased> REDACTED]`; partial style, ONLY for detectorIds `card`, `phone-in`, `aadhaar` → every char except the last 4 becomes `x` (spaces/hyphens preserved as-is); all other ids get label mask even in partial style.

- [ ] **Step 1: Write failing tests**

`src/detectors/__tests__/mask.test.ts`:
```ts
import { describe, expect, it } from 'vitest';
import { sanitize } from '../mask';
import type { Finding } from '../types';

const f = (over: Partial<Finding>): Finding => ({
  detectorId: 'email',
  label: 'Email address',
  category: 'universal',
  text: '',
  start: 0,
  end: 0,
  confidence: 'pattern',
  ...over,
});

describe('sanitize label style', () => {
  it('replaces with label mask', () => {
    const text = 'mail a@b.com now';
    const findings = [f({ text: 'a@b.com', start: 5, end: 12 })];
    expect(sanitize(text, findings, 'label')).toBe('mail [EMAIL ADDRESS REDACTED] now');
  });

  it('handles multiple findings with offset integrity', () => {
    const text = 'a@b.com and c@d.com';
    const findings = [
      f({ text: 'a@b.com', start: 0, end: 7 }),
      f({ text: 'c@d.com', start: 12, end: 19 }),
    ];
    expect(sanitize(text, findings, 'label')).toBe(
      '[EMAIL ADDRESS REDACTED] and [EMAIL ADDRESS REDACTED]',
    );
  });
});

describe('sanitize partial style', () => {
  it('x-masks numeric types preserving last 4 and separators', () => {
    const text = 'card 4532 0151 1283 0366 ok';
    const findings = [
      f({ detectorId: 'card', label: 'Card number', text: '4532 0151 1283 0366', start: 5, end: 24 }),
    ];
    expect(sanitize(text, findings, 'partial')).toBe('card xxxx xxxx xxxx 0366 ok');
  });

  it('falls back to label mask for non-numeric types', () => {
    const text = 'mail a@b.com now';
    const findings = [f({ text: 'a@b.com', start: 5, end: 12 })];
    expect(sanitize(text, findings, 'partial')).toBe('mail [EMAIL ADDRESS REDACTED] now');
  });
});
```

- [ ] **Step 2: Run tests to verify failure**

Run: `npx vitest run src/detectors/__tests__/mask.test.ts`
Expected: FAIL (cannot resolve `../mask`).

- [ ] **Step 3: Implement**

`src/detectors/mask.ts`:
```ts
import type { Finding } from './types';

export type MaskStyle = 'label' | 'partial';

const PARTIAL_IDS = new Set(['card', 'phone-in', 'aadhaar']);

function partialMask(text: string): string {
  const chars = text.split('');
  const digitPositions = chars
    .map((c, i) => (/[0-9]/.test(c) ? i : -1))
    .filter((i) => i !== -1);
  const keep = new Set(digitPositions.slice(-4));
  return chars
    .map((c, i) => {
      if (!/[0-9]/.test(c)) return c;
      return keep.has(i) ? c : 'x';
    })
    .join('');
}

export function sanitize(text: string, findings: Finding[], style: MaskStyle): string {
  const sorted = [...findings].sort((a, b) => b.start - a.start);
  let out = text;
  for (const f of sorted) {
    const usePartial = style === 'partial' && PARTIAL_IDS.has(f.detectorId);
    const replacement = usePartial
      ? partialMask(f.text)
      : `[${f.label.toUpperCase()} REDACTED]`;
    out = out.slice(0, f.start) + replacement + out.slice(f.end);
  }
  return out;
}
```

(Replacing back-to-front keeps earlier offsets valid — that's why the sort is descending.)

- [ ] **Step 4: Run tests to verify pass**

Run: `npx vitest run src/detectors/__tests__/mask.test.ts`
Expected: 4 tests PASS.

- [ ] **Step 5: Commit**

```bash
git add src/detectors
git commit -m "feat: sanitize with label and partial masking styles"
```

---

### Task 6: UI

**Files:**
- Create: `src/components/Header.tsx`, `src/components/TextInput.tsx`, `src/components/ResultsView.tsx`, `src/components/FindingsList.tsx`, `src/components/OutputPanel.tsx`, `src/sample.ts`
- Modify: `src/App.tsx` (replace placeholder)

**Interfaces:**
- Consumes: `detectAll`, `allDetectors`, `Finding` from `@/detectors`; `sanitize`, `MaskStyle` from `@/detectors/mask`.
- Produces: complete working UI. No new exports consumed by later tasks.

- [ ] **Step 1: Write sample text**

`src/sample.ts`:
```ts
export const SAMPLE_TEXT = `Hi team,

Sharing the onboarding details for our new analyst.
Name: Arjun Mehta, Email: arjun.mehta@example.com
Phone: +91 98765 43210
Aadhaar: 9999 9999 0019
PAN: ABCPE1234F
Salary account IFSC: SBIN0001234, UPI: arjun@ybl
Corporate card: 4532 0151 1283 0366
DOB: 12/04/1998
Laptop assigned from 10.0.0.42, docs at https://internal.example.com/onboarding

Please keep this confidential.`;
```

- [ ] **Step 2: Write components**

`src/components/Header.tsx`:
```tsx
export function Header({ dark, onToggleTheme }: { dark: boolean; onToggleTheme: () => void }) {
  return (
    <header className="border-b border-zinc-200 dark:border-zinc-800">
      <div className="mx-auto max-w-6xl px-4 py-4 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight">
            🛡️ PrivacyGuard
          </h1>
          <p className="text-sm text-zinc-500 dark:text-zinc-400">
            Everything runs in your browser — nothing is uploaded, ever.
          </p>
        </div>
        <button
          onClick={onToggleTheme}
          className="rounded-lg border border-zinc-300 dark:border-zinc-700 px-3 py-1.5 text-sm hover:bg-zinc-100 dark:hover:bg-zinc-800"
          aria-label="Toggle theme"
        >
          {dark ? '☀️ Light' : '🌙 Dark'}
        </button>
      </div>
    </header>
  );
}
```

`src/components/TextInput.tsx`:
```tsx
export function TextInput({
  value,
  onChange,
  onScan,
  onSample,
}: {
  value: string;
  onChange: (v: string) => void;
  onScan: () => void;
  onSample: () => void;
}) {
  const tooBig = value.length > 100_000;
  return (
    <section className="space-y-2">
      <textarea
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Paste any text here — an email, a document, a chat log…"
        className="w-full h-56 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 p-4 text-sm font-mono resize-y focus:outline-none focus:ring-2 focus:ring-indigo-500"
      />
      {tooBig && (
        <p className="text-xs text-amber-600 dark:text-amber-400">
          Large input — the scan may take a moment.
        </p>
      )}
      <div className="flex gap-2">
        <button
          onClick={onScan}
          disabled={value.trim().length === 0}
          className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-500 disabled:opacity-40 disabled:cursor-not-allowed"
        >
          Scan for personal data
        </button>
        <button
          onClick={onSample}
          className="rounded-lg border border-zinc-300 dark:border-zinc-700 px-4 py-2 text-sm hover:bg-zinc-100 dark:hover:bg-zinc-800"
        >
          Try sample text
        </button>
      </div>
    </section>
  );
}
```

`src/components/ResultsView.tsx`:
```tsx
import type { ReactNode } from 'react';
import type { Finding } from '@/detectors';

const CATEGORY_MARK = {
  indian: 'bg-orange-200 dark:bg-orange-900/60',
  universal: 'bg-sky-200 dark:bg-sky-900/60',
} as const;

export function ResultsView({ text, findings }: { text: string; findings: Finding[] }) {
  if (findings.length === 0) return null;
  const parts: ReactNode[] = [];
  let cursor = 0;
  findings.forEach((f, i) => {
    if (f.start > cursor) parts.push(text.slice(cursor, f.start));
    parts.push(
      <mark
        key={i}
        title={`${f.label} (${f.confidence})`}
        className={`${CATEGORY_MARK[f.category]} rounded px-0.5`}
      >
        {text.slice(f.start, f.end)}
      </mark>,
    );
    cursor = f.end;
  });
  parts.push(text.slice(cursor));
  return (
    <section>
      <h2 className="text-sm font-semibold mb-2">Detected in your text</h2>
      <pre className="whitespace-pre-wrap rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 p-4 text-sm font-mono">
        {parts}
      </pre>
    </section>
  );
}
```

`src/components/FindingsList.tsx`:
```tsx
import type { Finding } from '@/detectors';

export function FindingsList({
  findings,
  active,
  onToggle,
  onAll,
  onNone,
}: {
  findings: Finding[];
  active: boolean[];
  onToggle: (i: number) => void;
  onAll: () => void;
  onNone: () => void;
}) {
  return (
    <section className="space-y-2">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold">
          Findings ({findings.length})
        </h2>
        <div className="flex gap-2 text-xs">
          <button onClick={onAll} className="underline hover:no-underline">Redact all</button>
          <button onClick={onNone} className="underline hover:no-underline">Clear all</button>
        </div>
      </div>
      <ul className="space-y-1.5 max-h-72 overflow-y-auto pr-1">
        {findings.map((f, i) => (
          <li
            key={i}
            className="flex items-center gap-2 rounded-lg border border-zinc-200 dark:border-zinc-800 px-3 py-2 text-sm"
          >
            <input
              type="checkbox"
              checked={active[i]}
              onChange={() => onToggle(i)}
              className="accent-indigo-600"
              aria-label={`Redact ${f.label}`}
            />
            <span className="font-mono truncate flex-1">{f.text}</span>
            <span className="text-xs rounded-full bg-zinc-100 dark:bg-zinc-800 px-2 py-0.5 whitespace-nowrap">
              {f.label}
            </span>
            <span
              className={`text-xs rounded-full px-2 py-0.5 whitespace-nowrap ${
                f.confidence === 'validated'
                  ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/60 dark:text-emerald-300'
                  : 'bg-zinc-100 text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400'
              }`}
            >
              {f.confidence === 'validated' ? '✓ validated' : 'pattern'}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
```

`src/components/OutputPanel.tsx`:
```tsx
import { useState } from 'react';
import type { MaskStyle } from '@/detectors/mask';

export function OutputPanel({
  output,
  style,
  onStyle,
}: {
  output: string;
  style: MaskStyle;
  onStyle: (s: MaskStyle) => void;
}) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(output);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // Clipboard API unavailable — select the text so the user can Ctrl+C.
      const pre = document.getElementById('pg-output');
      if (pre) {
        const range = document.createRange();
        range.selectNodeContents(pre);
        const sel = window.getSelection();
        sel?.removeAllRanges();
        sel?.addRange(range);
      }
    }
  }

  return (
    <section className="space-y-2">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold">Sanitized output</h2>
        <div className="flex items-center gap-2">
          <select
            value={style}
            onChange={(e) => onStyle(e.target.value as MaskStyle)}
            className="rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-2 py-1 text-xs"
            aria-label="Masking style"
          >
            <option value="label">Label mask — [TYPE REDACTED]</option>
            <option value="partial">Partial mask — keep last 4 digits</option>
          </select>
          <button
            onClick={copy}
            className="rounded-lg bg-indigo-600 px-3 py-1 text-xs font-semibold text-white hover:bg-indigo-500"
          >
            {copied ? 'Copied ✓' : 'Copy'}
          </button>
        </div>
      </div>
      <pre
        id="pg-output"
        className="whitespace-pre-wrap rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 p-4 text-sm font-mono"
      >
        {output}
      </pre>
    </section>
  );
}
```

`src/App.tsx` (full replacement):
```tsx
import { useMemo, useState } from 'react';
import { detectAll, type Finding } from '@/detectors';
import { sanitize, type MaskStyle } from '@/detectors/mask';
import { Header } from '@/components/Header';
import { TextInput } from '@/components/TextInput';
import { ResultsView } from '@/components/ResultsView';
import { FindingsList } from '@/components/FindingsList';
import { OutputPanel } from '@/components/OutputPanel';
import { SAMPLE_TEXT } from '@/sample';

export default function App() {
  const [text, setText] = useState('');
  const [scanned, setScanned] = useState<string | null>(null);
  const [findings, setFindings] = useState<Finding[]>([]);
  const [active, setActive] = useState<boolean[]>([]);
  const [style, setStyle] = useState<MaskStyle>('label');
  const [dark, setDark] = useState(
    () => window.matchMedia('(prefers-color-scheme: dark)').matches,
  );

  function toggleTheme() {
    setDark((v) => {
      document.documentElement.classList.toggle('dark', !v);
      return !v;
    });
  }
  // Apply initial theme once.
  useMemo(() => document.documentElement.classList.toggle('dark', dark), []);

  function scan() {
    const f = detectAll(text);
    setScanned(text);
    setFindings(f);
    setActive(f.map(() => true));
  }

  const output = useMemo(() => {
    if (scanned === null) return '';
    return sanitize(scanned, findings.filter((_, i) => active[i]), style);
  }, [scanned, findings, active, style]);

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100">
      <Header dark={dark} onToggleTheme={toggleTheme} />
      <main className="mx-auto max-w-6xl px-4 py-6 space-y-6">
        <TextInput
          value={text}
          onChange={setText}
          onScan={scan}
          onSample={() => setText(SAMPLE_TEXT)}
        />
        {scanned !== null && findings.length === 0 && (
          <p className="rounded-xl border border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950 p-4 text-sm">
            ✅ No personal data detected. Looks clean!
          </p>
        )}
        {findings.length > 0 && (
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="space-y-6">
              <ResultsView text={scanned!} findings={findings} />
              <FindingsList
                findings={findings}
                active={active}
                onToggle={(i) =>
                  setActive((a) => a.map((v, j) => (j === i ? !v : v)))
                }
                onAll={() => setActive(findings.map(() => true))}
                onNone={() => setActive(findings.map(() => false))}
              />
            </div>
            <OutputPanel output={output} style={style} onStyle={setStyle} />
          </div>
        )}
      </main>
      <footer className="mx-auto max-w-6xl px-4 py-6 text-xs text-zinc-400 dark:text-zinc-600">
        Open source · Pattern + checksum based detection (Luhn, Verhoeff) ·
        Indian IDs & universal formats
      </footer>
    </div>
  );
}
```

- [ ] **Step 3: Typecheck + build**

Run: `npm run build`
Expected: PASS (tsc + vite build clean).

- [ ] **Step 4: Verify in browser preview**

Start the dev server via the browser preview tooling (launch.json name `privacy-guard`, `npm run dev`, port 5173). Verify: sample → scan → findings highlighted → toggle a finding → output updates → partial mask keeps last 4 of card/phone/aadhaar → copy works → theme toggle works.

- [ ] **Step 5: Commit**

```bash
git add src index.html
git commit -m "feat: PrivacyGuard UI — scan, highlight, redact, copy"
```

---

### Task 7: README + GitHub Pages deploy workflow

**Files:**
- Create: `README.md`, `.github/workflows/deploy.yml`

**Interfaces:**
- Consumes: `npm run build` producing `dist/`.
- Produces: auto-deploy to `https://aamirabdkhan.github.io/privacy-guard/` on push to `main`.

- [ ] **Step 1: Write README**

`README.md`:
```markdown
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
```

- [ ] **Step 2: Write deploy workflow**

`.github/workflows/deploy.yml`:
```yaml
name: Deploy to GitHub Pages

on:
  push:
    branches: [main]
  workflow_dispatch:

permissions:
  contents: read
  pages: write
  id-token: write

concurrency:
  group: pages
  cancel-in-progress: true

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 22
          cache: npm
      - run: npm ci
      - run: npm test
      - run: npm run build
      - uses: actions/upload-pages-artifact@v3
        with:
          path: dist

  deploy:
    needs: build
    runs-on: ubuntu-latest
    environment:
      name: github-pages
      url: ${{ steps.deployment.outputs.page_url }}
    steps:
      - id: deployment
        uses: actions/deploy-pages@v4
```

- [ ] **Step 3: Commit**

```bash
git add README.md .github
git commit -m "docs: README; ci: GitHub Pages deploy workflow"
```

---

### Task 8: Final verification & handoff to user for push

**Files:** none (verification only)

- [ ] **Step 1: Full test suite**

Run: `npm test`
Expected: all tests PASS.

- [ ] **Step 2: Production build**

Run: `npm run build`
Expected: clean build.

- [ ] **Step 3: Verify git author on all commits**

Run: `git log --format='%an <%ae>'` — every line must be `aamirabdkhan <aamirabdkpc@gmail.com>`; `git log --format='%b' | grep -i co-authored` must output nothing.

- [ ] **Step 4: User-side push checklist (requires user's GitHub auth — cannot be done by the agent alone)**

1. Create empty repo `privacy-guard` on github.com/aamirabdkhan (no README/license — history already exists locally).
2. `git remote add origin https://github.com/aamirabdkhan/privacy-guard.git && git push -u origin main`
3. Repo Settings → Pages → Source: **GitHub Actions**.
4. Wait for the "Deploy to GitHub Pages" action to go green; app is live at `https://aamirabdkhan.github.io/privacy-guard/`.
```
