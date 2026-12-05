import nodemailer from 'nodemailer';
import type { Lang } from '@arka/shared';
import { prisma } from '../db';
import { esc } from '../lib/escape';
import { getCredit } from '../lib/credit';
import { config } from '../config';
import { getSettings, type SmtpSettings } from './settings';

export const MAX_EMAIL_ATTEMPTS = 5;

function transport(s: SmtpSettings) {
  return nodemailer.createTransport({
    host: s.host,
    port: Number(s.port) || 465,
    secure: !!s.secure,
    auth: s.user ? { user: s.user, pass: s.password } : undefined,
    connectionTimeout: 15_000,
    greetingTimeout: 10_000,
    socketTimeout: 20_000,
  });
}

export function smtpConfigured(s: SmtpSettings): boolean {
  return !!(s.host && (s.fromEmail || s.user));
}

function from(s: SmtpSettings) {
  return { name: s.fromName || 'Arka Seeds', address: s.fromEmail || s.user };
}

export async function sendTestEmail(to: string): Promise<void> {
  const s = await getSettings();
  if (!smtpConfigured(s.smtp)) throw new Error('SMTP is not configured');
  await transport(s.smtp).sendMail({
    from: from(s.smtp),
    to,
    subject: 'Arka Seeds website – test email',
    text: 'Email delivery from the Arka Seeds website is working.',
    html: '<p>Email delivery from the <b>Arka Seeds</b> website is working. ✅</p>',
  });
}

const AUTO_REPLY: Record<Lang, { subject: string; body: (name: string) => string }> = {
  en: {
    subject: 'Thank you for your enquiry – Arka Seeds',
    body: (n) => `Dear ${n},\n\nThank you for contacting Arka Seeds. We have received your enquiry and our team will get back to you shortly.\n\nRegards,\nArka Seeds`,
  },
  te: {
    subject: 'మీ విచారణకు ధన్యవాదాలు – ఆర్కా సీడ్స్',
    body: (n) => `ప్రియమైన ${n},\n\nఆర్కా సీడ్స్‌ను సంప్రదించినందుకు ధన్యవాదాలు. మీ విచారణ మాకు అందింది, మా బృందం త్వరలో మిమ్మల్ని సంప్రదిస్తుంది.\n\nధన్యవాదాలతో,\nఆర్కా సీడ్స్`,
  },
  hi: {
    subject: 'आपकी पूछताछ के लिए धन्यवाद – अर्का सीड्स',
    body: (n) => `प्रिय ${n},\n\nअर्का सीड्स से संपर्क करने के लिए धन्यवाद। हमें आपकी पूछताछ मिल गई है, हमारी टीम जल्द ही आपसे संपर्क करेगी।\n\nसादर,\nअर्का सीड्स`,
  },
};

/** Sends the admin notification (and optional auto-reply) for one enquiry. Never throws. */
export async function sendEnquiryEmails(enquiryId: number): Promise<void> {
  const enquiry = await prisma.enquiry.findUnique({
    where: { id: enquiryId },
    include: { products: { include: { product: true } } },
  });
  if (!enquiry || enquiry.emailStatus === 'SENT') return;
  const s = await getSettings();
  const recipients = (s['enquiry.recipients'] || []).filter(Boolean);
  if (!smtpConfigured(s.smtp) || recipients.length === 0) {
    await prisma.enquiry.update({ where: { id: enquiryId }, data: { emailStatus: 'SKIPPED', emailError: 'Email not configured in Settings' } });
    return;
  }
  const products = enquiry.products.map((ep) => (ep.product.name as Record<string, string>).en).join(', ');
  const rows: [string, string | null | undefined][] = [
    ['Name', enquiry.name],
    ['Phone', enquiry.phone],
    ['Email', enquiry.email],
    ['Village / Mandal', enquiry.village],
    ['District', enquiry.district],
    ['State', enquiry.state],
    ['Products', products],
    ['Quantity', enquiry.quantity],
    ['Message', enquiry.message],
    ['Language', enquiry.lang],
    ['Page', enquiry.sourceUrl],
    ['Received', enquiry.createdAt.toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })],
  ];
  const credit = getCredit('en');
  const html = `<div style="font-family:Arial,sans-serif;font-size:14px;color:#1b1b1b">
<h2 style="color:#1f5e2e;margin:0 0 12px">New enquiry #${enquiry.id}</h2>
<table cellpadding="6" style="border-collapse:collapse">${rows
    .filter(([, v]) => v)
    .map(([k, v]) => `<tr><td style="border-bottom:1px solid #eee;color:#666;white-space:nowrap"><b>${esc(k)}</b></td><td style="border-bottom:1px solid #eee">${esc(v).replace(/\n/g, '<br>')}</td></tr>`)
    .join('')}</table>
<p style="margin-top:16px"><a href="tel:${esc(enquiry.phone)}">Call</a> · <a href="https://wa.me/91${esc(enquiry.phone.slice(-10))}">WhatsApp</a> · <a href="${esc(config.publicUrl)}/admin/enquiries/${enquiry.id}">Open in admin</a></p>${credit ? `<p style="margin-top:24px;color:#999;font-size:12px">${esc(credit.text)} ${credit.url ? `<a href="${esc(credit.url)}" style="color:#999">${esc(credit.name)}</a>` : esc(credit.name)}</p>` : ''}</div>`;
  const text = rows.filter(([, v]) => v).map(([k, v]) => `${k}: ${v}`).join('\n');

  try {
    const tx = transport(s.smtp);
    await tx.sendMail({
      from: from(s.smtp),
      to: recipients,
      replyTo: enquiry.email || undefined,
      subject: `New enquiry from ${enquiry.name} (${enquiry.phone})${products ? ` – ${products}` : ''}`,
      text,
      html,
    });
    if (s['enquiry.autoReply'] && enquiry.email) {
      const lang = (['en', 'te', 'hi'].includes(enquiry.lang) ? enquiry.lang : 'en') as Lang;
      const tpl = AUTO_REPLY[lang];
      await tx.sendMail({ from: from(s.smtp), to: enquiry.email, subject: tpl.subject, text: tpl.body(enquiry.name) }).catch(() => undefined);
    }
    await prisma.enquiry.update({ where: { id: enquiryId }, data: { emailStatus: 'SENT', emailAttempts: { increment: 1 }, emailError: null } });
  } catch (err) {
    const msg = (err as Error).message?.slice(0, 480) || 'Unknown error';
    // eslint-disable-next-line no-console
    console.error(`[mail] enquiry ${enquiryId} failed: ${msg}`);
    await prisma.enquiry.update({
      where: { id: enquiryId },
      data: { emailStatus: 'FAILED', emailAttempts: { increment: 1 }, emailError: msg },
    });
  }
}

/** Retries failed/pending enquiry emails (called by the cPanel cron job). */
export async function retryPendingEmails(): Promise<number> {
  const pending = await prisma.enquiry.findMany({
    where: {
      OR: [{ emailStatus: 'FAILED' }, { emailStatus: 'PENDING', createdAt: { lt: new Date(Date.now() - 2 * 60_000) } }],
      emailAttempts: { lt: MAX_EMAIL_ATTEMPTS },
    },
    select: { id: true },
    take: 20,
  });
  for (const e of pending) await sendEnquiryEmails(e.id);
  return pending.length;
}
