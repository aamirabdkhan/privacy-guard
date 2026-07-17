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
