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
