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
    regex: /(?<!\d)(?<!\+)(?:\+91[ -]?)?[6-9]\d{4}[ -]?\d{5}\b/g,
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
