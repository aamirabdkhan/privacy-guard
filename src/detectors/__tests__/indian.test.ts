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
  it('does not match digits inside longer digit runs', () => {
    expect(ids('card 4123456789012345 end')).not.toContain('phone-in');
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
