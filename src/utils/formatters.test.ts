import { describe, it, expect } from 'vitest';
import { formatINR, generateUUID, formatDateLabel, getCurrentMonthKey } from './formatters';

describe('Formatters & Utilities', () => {
  it('formats Indian Rupee correctly according to the Indian numbering system', () => {
    expect(formatINR(500)).toBe('₹500');
    expect(formatINR(123456)).toBe('₹1,23,456');
    expect(formatINR(1234.5)).toBe('₹1,234.5');
    expect(formatINR(10000000)).toBe('₹1,00,00,000');
    expect(formatINR(-4500)).toBe('- ₹4,500');
    expect(formatINR(5000, true)).toBe('+ ₹5,000');
  });

  it('generates valid UUIDs', () => {
    const id1 = generateUUID();
    const id2 = generateUUID();
    expect(id1).not.toBe(id2);
    expect(id1).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i);
  });

  it('formats date labels correctly', () => {
    const now = new Date();
    const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    expect(formatDateLabel(today)).toBe('Today');

    const y = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
    const yesterday = `${y.getFullYear()}-${String(y.getMonth() + 1).padStart(2, '0')}-${String(y.getDate()).padStart(2, '0')}`;
    expect(formatDateLabel(yesterday)).toBe('Yesterday');
  });

  it('extracts current month key', () => {
    const d = new Date(2026, 4, 15); // May 2026
    expect(getCurrentMonthKey(d)).toBe('2026-05');
  });
});
