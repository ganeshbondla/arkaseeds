import { describe, expect, it } from 'vitest';
import { buildWhatsAppLink, buildWhatsAppText, durationBounds, enquirySchema, formatSpecValue, normalisePhone, seasonsOf, slugify, validateEnquiry } from '@arka/shared';

describe('formatSpecValue', () => {
  it('formats a duration per season in each language', () => {
    const data = { kharif: { min: 130, max: 135 }, rabi: { min: 120, max: 125 } };
    expect(formatSpecValue('SEASON_DURATION', data, {}, { lang: 'en' })).toBe('Kharif: 130–135 days · Rabi: 120–125 days');
    expect(formatSpecValue('SEASON_DURATION', data, {}, { lang: 'te' })).toBe('ఖరీఫ్: 130–135 రోజులు · రబీ: 120–125 రోజులు');
  });
  it('formats ranges with qualifier, unit and note', () => {
    expect(formatSpecValue('RANGE', { min: 95, max: 100 }, { qualifier: 'Medium' }, { lang: 'en', unitLabel: 'cm' })).toBe('Medium 95–100 cm');
    expect(formatSpecValue('RANGE', { min: 19, max: 20 }, { note: 'strong' }, { lang: 'en' })).toBe('19–20 (strong)');
    expect(formatSpecValue('RANGE', { min: 5, max: 5 }, {}, { lang: 'en', unitLabel: 'ft' })).toBe('5 ft');
  });
  it('uses option labels and season names', () => {
    expect(formatSpecValue('SELECT', { option: 'long_slender' }, {}, { lang: 'en', optionLabels: { long_slender: 'Long Slender' } })).toBe('Long Slender');
    expect(formatSpecValue('SEASONS', { kharif: true, rabi: true }, { note: 'All soils' }, { lang: 'hi' })).toBe('खरीफ और रबी · All soils');
    expect(formatSpecValue('LIST', {}, { items: [' a ', '', 'b'] }, { lang: 'en' })).toEqual(['a', 'b']);
  });
  it('derives duration bounds and seasons', () => {
    expect(durationBounds({ all: { min: 110, max: 115 } })).toEqual({ min: 110, max: 115 });
    expect(durationBounds({ kharif: { min: 130, max: 135 }, rabi: { min: 120, max: 125 } })).toEqual({ min: 120, max: 135 });
    expect(durationBounds(null)).toEqual({ min: null, max: null });
    expect(seasonsOf({ rabi: { min: 1, max: 2 } })).toEqual(['rabi']);
  });
});

describe('enquiry helpers', () => {
  it('validates Indian mobile numbers', () => {
    expect(validateEnquiry({ name: 'Ravi', phone: '98765 43210' })).toEqual({});
    expect(validateEnquiry({ name: 'R', phone: '12345' })).toEqual({ name: 'name_required', phone: 'phone_invalid' });
    expect(validateEnquiry({ name: 'Ravi', phone: '+91 9876543210', email: 'bad' }).email).toBe('email_invalid');
    expect(normalisePhone('+91 98765-43210')).toBe('9876543210');
  });
  it('builds a WhatsApp link with the details typed in', () => {
    const text = buildWhatsAppText({ name: 'Ravi', phone: '9876543210', place: 'Medchal', products: ['RNR 15048'], quantity: '20 bags' });
    expect(text).toContain('Name: Ravi');
    expect(text).toContain('RNR 15048');
    const link = buildWhatsAppLink('+91 83330 06413', text);
    expect(link.startsWith('https://wa.me/918333006413?text=')).toBe(true);
    expect(decodeURIComponent(link.split('text=')[1]!)).toBe(text);
  });
  it('schema rejects bad input and keeps the honeypot', () => {
    expect(enquirySchema.safeParse({ name: 'Ravi', phone: '9876543210', lang: 'te' }).success).toBe(true);
    expect(enquirySchema.safeParse({ name: 'Ravi', phone: '123', lang: 'te' }).success).toBe(false);
    const r = enquirySchema.safeParse({ name: 'Bot', phone: '9876543210', website: 'http://spam' });
    expect(r.success && r.data.website).toBeTruthy();
  });
  it('slugifies names', () => {
    expect(slugify('Sun Poorna - 22')).toBe('sun-poorna-22');
    expect(slugify('  Arka  Green Grass ')).toBe('arka-green-grass');
  });
});
