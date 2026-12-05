
export const INDIAN_PHONE = /^(?:\+?91[\s-]?|0)?[6-9]\d{9}$/;

export function normalisePhone(p: string): string {
  const digits = p.replace(/\D/g, '');
  return digits.slice(-10);
}

export interface WhatsAppDetails {
  name: string;
  phone: string;
  place?: string;
  products?: string[];
  quantity?: string;
  message?: string;
}

export function buildWhatsAppText(d: WhatsAppDetails, heading = 'New enquiry – Arka Seeds'): string {
  const lines = [
    `*${heading}*`,
    `Name: ${d.name}`,
    `Phone: ${d.phone}`,
    d.place ? `Place: ${d.place}` : '',
    d.products && d.products.length ? `Product: ${d.products.join(', ')}` : '',
    d.quantity ? `Quantity: ${d.quantity}` : '',
    d.message ? `Message: ${d.message}` : '',
  ];
  return lines.filter(Boolean).join('\n');
}

export function buildWhatsAppLink(number: string, text: string): string {
  let digits = (number || '').replace(/\D/g, '');
  if (digits.length === 10) digits = `91${digits}`;
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}

/** Lightweight validation for the browser (same rules as enquirySchema, without shipping zod). */
export function validateEnquiry(d: { name?: string; phone?: string; email?: string }): Record<string, string> {
  const errors: Record<string, string> = {};
  if (!d.name || d.name.trim().length < 2) errors.name = 'name_required';
  if (!INDIAN_PHONE.test((d.phone || '').replace(/[\s-]/g, ''))) errors.phone = 'phone_invalid';
  if (d.email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(d.email.trim())) errors.email = 'email_invalid';
  return errors;
}
