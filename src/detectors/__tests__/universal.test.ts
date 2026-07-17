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
  it('excludes trailing punctuation from urls', () => {
    const findings = detectAll('see https://example.com/a?b=1. done', universalDetectors);
    const urlFinding = findings.find((f) => f.detectorId === 'url');
    expect(urlFinding?.text).toBe('https://example.com/a?b=1');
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
