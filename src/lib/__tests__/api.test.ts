import { describe, expect, it } from 'vitest';
import {
  rateLimit,
  requireInt,
  requireString,
  ValidationError,
} from '@/lib/api';

describe('validation helpers', () => {
  it('requireString trims and bounds length', () => {
    expect(requireString('  hello  ', 'name')).toBe('hello');
    expect(() => requireString('a', 'name', { min: 2 })).toThrow(ValidationError);
    expect(() => requireString(42, 'name')).toThrow(ValidationError);
    expect(() => requireString('x'.repeat(501), 'name')).toThrow(ValidationError);
  });

  it('requireString applies patterns', () => {
    expect(requireString('abc-123', 'slug', { pattern: /^[a-z0-9-]+$/ })).toBe('abc-123');
    expect(() => requireString('ABC', 'slug', { pattern: /^[a-z]+$/ })).toThrow(ValidationError);
  });

  it('requireInt enforces integer bounds', () => {
    expect(requireInt(5, 'qty', 1, 10)).toBe(5);
    expect(requireInt('7', 'qty')).toBe(7); // numeric strings are accepted
    expect(() => requireInt(1.5, 'qty')).toThrow(ValidationError);
    expect(() => requireInt(0, 'qty', 1)).toThrow(ValidationError);
    expect(() => requireInt(true, 'qty')).toThrow(ValidationError);
    expect(() => requireInt(undefined, 'qty')).toThrow(ValidationError);
  });
});

describe('rate limiting', () => {
  it('allows up to max hits then blocks within the window', () => {
    const key = `unit-test-${Math.random()}`;
    expect(rateLimit(key, 3, 60_000)).toBe(true);
    expect(rateLimit(key, 3, 60_000)).toBe(true);
    expect(rateLimit(key, 3, 60_000)).toBe(true);
    expect(rateLimit(key, 3, 60_000)).toBe(false);
  });

  it('uses separate buckets per key', () => {
    const a = `unit-a-${Math.random()}`;
    const b = `unit-b-${Math.random()}`;
    expect(rateLimit(a, 1, 60_000)).toBe(true);
    expect(rateLimit(a, 1, 60_000)).toBe(false);
    expect(rateLimit(b, 1, 60_000)).toBe(true);
  });
});
