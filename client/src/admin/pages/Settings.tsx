import { useEffect, useState, type ReactNode } from 'react';
import { type Lang } from '@arka/shared';
import { Icon } from '../../components/Icon';
import { adminApi, useAdminData } from '../api';
import { useAuth } from '../AdminApp';
import { Card, EditLangProvider, ErrorBox, Field, I18nInput, ImageField, LangTabs, Loading, PageHead, Switch, useAction, useUnsavedWarning } from '../ui';
import type { I18n, MediaRow } from '../types';

interface Smtp {
  host: string;
  port: number;
  secure: boolean;
  user: string;
  password?: string;
  fromName: string;
  fromEmail: string;
}
interface S {
  'company.name': string;
  'company.tagline': I18n;
  'company.secondaryTagline': I18n;
  'brand.logoMediaId': number | null;
  'contact.phone': string;
  'contact.whatsapp': string;
  'contact.email': string;
  'contact.address': I18n;
  'contact.mapUrl': string;
  'contact.mapEmbedUrl': string;
  'contact.geo': { lat: number | null; lng: number | null };
  'social.links': { facebook?: string; instagram?: string; youtube?: string; x?: string };
  'prices.show': boolean;
  'prices.currency': string;
  'enquiry.recipients': string[];
  'enquiry.autoReply': boolean;
  smtp: Smtp;
  'seo.defaultTitle': I18n;
  'seo.defaultDescription': I18n;
  'seo.gscVerification': string;
  'analytics.gaId': string;
}

const SECTIONS = [
  ['contact', 'Contact & WhatsApp'],
  ['prices', 'Prices'],
  ['email', 'Enquiry emails'],
  ['company', 'Company & logo'],
  ['seo', 'SEO & analytics'],
] as const;

function Section({ id, title, children, help }: { id: string; title: string; children: ReactNode; help?: ReactNode }) {
  return (
    <div id={id} className="adm-anchor">
      <Card title={title} className="mb-4">
        {help && <p className="text-muted small">{help}</p>}
        {children}
      </Card>
    </div>
  );
}

const num = (s: string) => (s.trim() === '' || Number.isNaN(Number(s)) ? null : Number(s));

export default function Settings() {
  const { admin } = useAuth();
  const { data, error, reload } = useAdminData<{ settings: S; smtpPasswordSet: boolean }>('/settings');
  const [s, setS] = useState<S | null>(null);
  const [saved, setSaved] = useState('');
  const [lang, setLang] = useState<Lang>('en');
  const [logo, setLogo] = useState<MediaRow | null>(null);
  const [testTo, setTestTo] = useState(admin.email);
  const [recipients, setRecipients] = useState('');
  const { busy, run } = useAction();

  useEffect(() => {
    if (!data) return;
    setS(data.settings);
    setSaved(JSON.stringify(data.settings));
    setRecipients(data.settings['enquiry.recipients'].join(', '));
    const id = data.settings['brand.logoMediaId'];
    if (id) adminApi.get<MediaRow>(`/media/${id}`).then(setLogo, () => setLogo(null));
  }, [data]);

  useEffect(() => {
    if (s && location.hash) document.querySelector(location.hash)?.scrollIntoView();
  }, [!!s]); // eslint-disable-line react-hooks/exhaustive-deps

  const recipientList = recipients.split(/[,\s;]+/).map((x) => x.trim()).filter(Boolean);
  const dirty = !!s && (JSON.stringify(s) !== saved || recipientList.join(',') !== (JSON.parse(saved || '{}')['enquiry.recipients'] || []).join(','));
  useUnsavedWarning(dirty);

  if (error) return <ErrorBox error={error} onRetry={reload} />;
  if (!s || !data) return <Loading />;
  const set = <K extends keyof S>(k: K, v: S[K]) => setS((x) => (x ? { ...x, [k]: v } : x));
  const smtp = (d: Partial<Smtp>) => set('smtp', { ...s.smtp, ...d });

  const save = async () => {
    const body: Partial<S> = { ...s, 'enquiry.recipients': recipientList };
    if (!s.smtp.password) body.smtp = { ...s.smtp, password: '' };
    const r = await run(() => adminApi.put<{ settings: S; smtpPasswordSet: boolean }>('/settings', body), 'Settings saved');
    if (r) {
      setS(r.settings);
      setSaved(JSON.stringify(r.settings));
      setRecipients(r.settings['enquiry.recipients'].join(', '));
      reload();
    }
  };

  return (
    <EditLangProvider value={lang}>
      <PageHead title="Settings" sub="Contact details, WhatsApp number, email and prices." />
      <div className="adm-sticky">
        <LangTabs value={lang} onChange={setLang} />
        <button type="button" className="btn btn-success ms-auto" disabled={busy || !dirty} onClick={save}>
          <Icon name="check" size={16} /> Save settings
        </button>
      </div>
      <div className="row g-4">
        <div className="col-lg-3 d-none d-lg-block">
          <nav className="list-group adm-settings-nav">
            {SECTIONS.map(([id, t]) => (
              <a key={id} href={`#${id}`} className="list-group-item list-group-item-action">
                {t}
              </a>
            ))}
          </nav>
        </div>
        <div className="col-lg-9">
          <Section id="contact" title="Contact & WhatsApp" help="Shown in the header, footer, contact page and used for the WhatsApp button.">
            <div className="row">
              <div className="col-md-6">
                <Field label="Phone number" htmlFor="phone">
                  <input id="phone" className="form-control" value={s['contact.phone']} onChange={(e) => set('contact.phone', e.target.value)} placeholder="+91 83330 06413" />
                </Field>
              </div>
              <div className="col-md-6">
                <Field label="WhatsApp number" htmlFor="wa" help="With country code. Enquiries open WhatsApp to this number.">
                  <input id="wa" className="form-control" value={s['contact.whatsapp']} onChange={(e) => set('contact.whatsapp', e.target.value)} placeholder="+91 83330 06413" />
                </Field>
              </div>
              <div className="col-md-6">
                <Field label="Public email" htmlFor="pemail">
                  <input id="pemail" type="email" className="form-control" value={s['contact.email']} onChange={(e) => set('contact.email', e.target.value)} />
                </Field>
              </div>
            </div>
            <I18nInput id="address" label="Address" multiline={3} value={s['contact.address']} onChange={(v) => set('contact.address', v)} />
            <Field label="Google Maps link" htmlFor="map" help="Opens when visitors tap “Get directions”.">
              <input id="map" className="form-control" value={s['contact.mapUrl']} onChange={(e) => set('contact.mapUrl', e.target.value)} />
            </Field>
            <Field label="Google Maps embed link" htmlFor="embed" help="Google Maps → Share → Embed a map → copy only the src=&quot;…&quot; link.">
              <input id="embed" className="form-control" value={s['contact.mapEmbedUrl']} onChange={(e) => set('contact.mapEmbedUrl', e.target.value)} />
            </Field>
            <div className="row">
              <div className="col-6">
                <Field label="Latitude" htmlFor="lat" help="Optional, helps Google Maps listing">
                  <input id="lat" className="form-control" inputMode="decimal" value={s['contact.geo'].lat ?? ''} onChange={(e) => set('contact.geo', { ...s['contact.geo'], lat: num(e.target.value) })} />
                </Field>
              </div>
              <div className="col-6">
                <Field label="Longitude" htmlFor="lng">
                  <input id="lng" className="form-control" inputMode="decimal" value={s['contact.geo'].lng ?? ''} onChange={(e) => set('contact.geo', { ...s['contact.geo'], lng: num(e.target.value) })} />
                </Field>
              </div>
            </div>
            <div className="row">
              {(['facebook', 'instagram', 'youtube', 'x'] as const).map((k) => (
                <div className="col-md-6" key={k}>
                  <Field label={k === 'x' ? 'X (Twitter)' : k[0]!.toUpperCase() + k.slice(1)} htmlFor={`soc-${k}`}>
                    <input id={`soc-${k}`} className="form-control" placeholder="https://" value={s['social.links'][k] || ''} onChange={(e) => set('social.links', { ...s['social.links'], [k]: e.target.value })} />
                  </Field>
                </div>
              ))}
            </div>
          </Section>

          <Section id="prices" title="Prices">
            <Switch
              id="prices-show"
              label={<strong>Show prices on the website</strong>}
              checked={s['prices.show']}
              onChange={(v) => set('prices.show', v)}
              help="Off = visitors see pack sizes only and are asked to enquire. You can override this for single products."
            />
          </Section>

          <Section id="email" title="Enquiry emails" help="When a visitor sends an enquiry it is saved here and emailed to the addresses below.">
            <Field label="Send enquiries to" htmlFor="rcpt" help="One or more emails, separated by commas. Empty = the public email above.">
              <input id="rcpt" className="form-control" value={recipients} onChange={(e) => setRecipients(e.target.value)} placeholder="sales@example.com, owner@example.com" />
            </Field>
            <Switch id="autoreply" label="Send a thank-you email to the visitor (if they give an email)" checked={s['enquiry.autoReply']} onChange={(v) => set('enquiry.autoReply', v)} />
            <h3 className="adm-subhead">Mail server (SMTP)</h3>
            <p className="small text-muted">
              In cPanel: Email Accounts → Connect Devices shows these values. Usually host <code>mail.yourdomain.com</code>, port 465 with SSL.
            </p>
            <div className="row">
              <div className="col-md-6">
                <Field label="SMTP host" htmlFor="smtp-host">
                  <input id="smtp-host" className="form-control" value={s.smtp.host} onChange={(e) => smtp({ host: e.target.value })} placeholder="mail.arkaseeds.com" />
                </Field>
              </div>
              <div className="col-6 col-md-3">
                <Field label="Port" htmlFor="smtp-port">
                  <input id="smtp-port" className="form-control" inputMode="numeric" value={s.smtp.port} onChange={(e) => smtp({ port: Number(e.target.value) || 0, secure: e.target.value === '465' ? true : e.target.value === '587' ? false : s.smtp.secure })} />
                </Field>
              </div>
              <div className="col-6 col-md-3 d-flex align-items-end">
                <Switch id="smtp-ssl" label="SSL/TLS" checked={s.smtp.secure} onChange={(v) => smtp({ secure: v })} />
              </div>
              <div className="col-md-6">
                <Field label="Username" htmlFor="smtp-user">
                  <input id="smtp-user" className="form-control" autoComplete="off" value={s.smtp.user} onChange={(e) => smtp({ user: e.target.value })} />
                </Field>
              </div>
              <div className="col-md-6">
                <Field label="Password" htmlFor="smtp-pass" help={data.smtpPasswordSet ? 'A password is saved. Leave empty to keep it.' : 'Stored encrypted.'}>
                  <input id="smtp-pass" type="password" className="form-control" autoComplete="new-password" value={s.smtp.password || ''} onChange={(e) => smtp({ password: e.target.value })} placeholder={data.smtpPasswordSet ? '••••••••' : ''} />
                </Field>
              </div>
              <div className="col-md-6">
                <Field label="From name" htmlFor="smtp-fromname">
                  <input id="smtp-fromname" className="form-control" value={s.smtp.fromName} onChange={(e) => smtp({ fromName: e.target.value })} />
                </Field>
              </div>
              <div className="col-md-6">
                <Field label="From email" htmlFor="smtp-from" help="Usually the same as the username.">
                  <input id="smtp-from" type="email" className="form-control" value={s.smtp.fromEmail} onChange={(e) => smtp({ fromEmail: e.target.value })} />
                </Field>
              </div>
            </div>
            <div className="adm-test-email">
              <input className="form-control" type="email" aria-label="Send test email to" value={testTo} onChange={(e) => setTestTo(e.target.value)} />
              <button
                type="button"
                className="btn btn-outline-success text-nowrap"
                disabled={busy || dirty}
                title={dirty ? 'Save settings first' : undefined}
                onClick={() => run(() => adminApi.post('/settings/test-email', { to: testTo }), `Test email sent to ${testTo}`)}
              >
                <Icon name="send" size={14} /> Send test email
              </button>
            </div>
            {dirty && <div className="form-text">Save the settings before sending a test email.</div>}
          </Section>

          <Section id="company" title="Company & logo">
            <Field label="Company name" htmlFor="cname">
              <input id="cname" className="form-control" value={s['company.name']} onChange={(e) => set('company.name', e.target.value)} />
            </Field>
            <I18nInput id="tagline" label="Tagline" value={s['company.tagline']} onChange={(v) => set('company.tagline', v)} />
            <I18nInput id="tagline2" label="Second tagline" value={s['company.secondaryTagline']} onChange={(v) => set('company.secondaryTagline', v)} />
            <ImageField
              label="Logo image (optional)"
              media={logo}
              folder="brand"
              help="Leave empty to use the built-in Arka Seeds logo."
              onChange={(m) => {
                setLogo(m);
                set('brand.logoMediaId', m?.id ?? null);
              }}
            />
          </Section>

          <Section id="seo" title="SEO & analytics">
            <I18nInput id="seo-title" label="Home page title (Google)" maxLength={160} value={s['seo.defaultTitle']} onChange={(v) => set('seo.defaultTitle', v)} />
            <I18nInput id="seo-desc" label="Home page description (Google)" maxLength={320} multiline={2} value={s['seo.defaultDescription']} onChange={(v) => set('seo.defaultDescription', v)} />
            <Field label="Google Search Console verification code" htmlFor="gsc" help="Only the content value of the HTML-tag method.">
              <input id="gsc" className="form-control" value={s['seo.gscVerification']} onChange={(e) => set('seo.gscVerification', e.target.value)} />
            </Field>
            <Field label="Google Analytics ID" htmlFor="ga" help="Looks like G-XXXXXXXXXX. Empty = no analytics.">
              <input id="ga" className="form-control" value={s['analytics.gaId']} onChange={(e) => set('analytics.gaId', e.target.value.trim().toUpperCase())} />
            </Field>
          </Section>
        </div>
      </div>
    </EditLangProvider>
  );
}
