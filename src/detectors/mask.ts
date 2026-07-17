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
  // Invariant: findings must be non-overlapping. This is guaranteed by detectAll.
  // Replacing back-to-front prevents offset corruption when ranges overlap.
  for (const f of sorted) {
    const usePartial = style === 'partial' && PARTIAL_IDS.has(f.detectorId);
    const replacement = usePartial
      ? partialMask(f.text)
      : `[${f.label.toUpperCase()} REDACTED]`;
    out = out.slice(0, f.start) + replacement + out.slice(f.end);
  }
  return out;
}
