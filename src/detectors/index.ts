import type { Detector, Finding } from './types';
import { universalDetectors } from './universal';
import { indianDetectors } from './indian';

export type { Category, Confidence, Detector, Finding } from './types';

function overlaps(a: Finding, b: Finding): boolean {
  return a.start < b.end && b.start < a.end;
}

// Priority order for greedy interval selection: validated beats pattern;
// on a confidence tie, longer span wins; on a length tie, earlier start wins
// (deterministic tiebreak).
function priorityCompare(a: Finding, b: Finding): number {
  if (a.confidence !== b.confidence) return a.confidence === 'validated' ? -1 : 1;
  const lenDiff = b.end - b.start - (a.end - a.start);
  if (lenDiff !== 0) return lenDiff;
  return a.start - b.start;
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

  // Priority-greedy interval selection: process candidates in priority order
  // and keep a finding only if it doesn't overlap anything already kept.
  // This guarantees the final set is fully non-overlapping (transitive),
  // unlike an incremental "compare against first overlapping rival" loop.
  const ordered = [...raw].sort(priorityCompare);
  const kept: Finding[] = [];
  for (const f of ordered) {
    if (!kept.some((k) => overlaps(f, k))) {
      kept.push(f);
    }
  }

  return kept.sort((a, b) => a.start - b.start);
}

export const allDetectors: Detector[] = [...indianDetectors, ...universalDetectors];
