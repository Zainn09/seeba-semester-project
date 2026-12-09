import { describe, expect, it } from 'vitest';
import { formatCents, parsePriceToCents } from '@/lib/money';

describe('money helpers', () => {
  it('formats cents as USD', () => {
    expect(formatCents(0)).toBe('$0.00');
    expect(formatCents(1999)).toBe('$19.99');
    expect(formatCents(1234567)).toBe('$12,345.67');
  });

  it('parses valid price strings', () => {
    expect(parsePriceToCents('19.99')).toBe(1999);
    expect(parsePriceToCents('$42')).toBe(4200);
    expect(parsePriceToCents('0.05')).toBe(5);
    expect(parsePriceToCents('7.5')).toBe(750);
  });

  it('rejects invalid price strings', () => {
    expect(parsePriceToCents('')).toBeNull();
    expect(parsePriceToCents('abc')).toBeNull();
    expect(parsePriceToCents('-5')).toBeNull();
    expect(parsePriceToCents('1.999')).toBeNull();
    expect(parsePriceToCents('1,000')).toBeNull();
  });
});
