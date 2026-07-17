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
    regex: /https?:\/\/[^\s<>"')]+[^\s<>"').,;:!?]/g,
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
