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
