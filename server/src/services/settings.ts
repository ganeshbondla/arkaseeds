import type { I18nText, Lang, SiteSettingsPublic } from '@arka/shared';
import { prisma } from '../db';
import { cache } from '../lib/cache';
import { decrypt, encrypt } from '../lib/crypto';
import { t } from '../lib/i18n';
import { imageDTO, loadMediaMap } from './media';

export interface SmtpSettings {
  host: string;
  port: number;
  secure: boolean;
  user: string;
  password: string;
  fromName: string;
  fromEmail: string;
}

export interface Settings {
  'company.name': string;
  'company.tagline': I18nText;
  'company.secondaryTagline': I18nText;
  'brand.logoMediaId': number | null;
  'contact.phone': string;
  'contact.whatsapp': string;
  'contact.email': string;
  'contact.address': I18nText;
  'contact.mapUrl': string;
  'contact.mapEmbedUrl': string;
  'contact.geo': { lat: number | null; lng: number | null };
  'social.links': { facebook?: string; instagram?: string; youtube?: string; x?: string };
  'prices.show': boolean;
  'prices.currency': string;
  'enquiry.recipients': string[];
  'enquiry.autoReply': boolean;
  smtp: SmtpSettings;
  'seo.defaultTitle': I18nText;
  'seo.defaultDescription': I18nText;
  'seo.gscVerification': string;
  'analytics.gaId': string;
}

export type SettingKey = keyof Settings;

export const SETTING_DEFAULTS: Settings = {
  'company.name': 'Arka Seeds',
  'company.tagline': {
    en: '“Agriculture will be shine” with Arka Seeds',
    te: 'ఆర్కా సీడ్స్‌తో “వ్యవసాయం వెలుగొందుతుంది”',
    hi: 'अर्का सीड्स के साथ “कृषि चमकेगी”',
  },
  'company.secondaryTagline': {
    en: 'Quality Seeds for a Prosperous Tomorrow',
    te: 'సమృద్ధిగల రేపటి కోసం నాణ్యమైన విత్తనాలు',
    hi: 'समृद्ध कल के लिए गुणवत्तापूर्ण बीज',
  },
  'brand.logoMediaId': null,
  'contact.phone': '+91 8333006413',
  'contact.whatsapp': '+91 8333006413',
  'contact.email': 'arkaseeds@gmail.com',
  'contact.address': {
    en: 'P.No. 10, Sy. No. 711/N/2/1/1, Lingapur X Road, Near Unik School, Dabirpur (V), Medchal (M), Medchal-Malkajgiri District, Telangana - 501401',
    te: 'ప్లాట్ నం. 10, సర్వే నం. 711/N/2/1/1, లింగాపూర్ ఎక్స్ రోడ్, యూనిక్ స్కూల్ దగ్గర, దబీర్‌పూర్ (గ్రా), మేడ్చల్ (మం), మేడ్చల్-మల్కాజ్‌గిరి జిల్లా, తెలంగాణ - 501401',
    hi: 'प्लॉट नं. 10, सर्वे नं. 711/N/2/1/1, लिंगापुर एक्स रोड, यूनिक स्कूल के पास, दबीरपुर (गाँव), मेडचल (मंडल), मेडचल-मलकाजगिरी जिला, तेलंगाना - 501401',
  },
  'contact.mapUrl': 'https://www.google.com/maps/search/?api=1&query=Lingapur+X+Road+Dabirpur+Medchal+Telangana+501401',
  'contact.mapEmbedUrl': 'https://www.google.com/maps?q=Dabirpur,+Medchal,+Telangana+501401&output=embed',
  'contact.geo': { lat: null, lng: null },
  'social.links': {},
  'prices.show': false,
  'prices.currency': 'INR',
  'enquiry.recipients': [],
  'enquiry.autoReply': true,
  smtp: { host: '', port: 465, secure: true, user: '', password: '', fromName: 'Arka Seeds', fromEmail: '' },
  'seo.defaultTitle': {
    en: 'Arka Seeds – Quality Paddy, Maize, Fodder Jowar & Sesamum Seeds',
    te: 'ఆర్కా సీడ్స్ – నాణ్యమైన వరి, మొక్కజొన్న, పశుగ్రాస జొన్న & నువ్వుల విత్తనాలు',
    hi: 'अर्का सीड्स – गुणवत्तापूर्ण धान, मक्का, चारा ज्वार और तिल के बीज',
  },
  'seo.defaultDescription': {
    en: 'Arka Seeds, Medchal, Telangana – high-yielding improved paddy, hybrid paddy, hybrid maize, fodder jowar and sesamum seeds for Kharif and Rabi. Tolerant to Blast & BPH.',
    te: 'ఆర్కా సీడ్స్, మేడ్చల్, తెలంగాణ – ఖరీఫ్ మరియు రబీ కోసం అధిక దిగుబడినిచ్చే మెరుగైన వరి, హైబ్రిడ్ వరి, హైబ్రిడ్ మొక్కజొన్న, పశుగ్రాస జొన్న మరియు నువ్వుల విత్తనాలు.',
    hi: 'अर्का सीड्स, मेडचल, तेलंगाना – खरीफ और रबी के लिए अधिक उपज वाले उन्नत धान, संकर धान, संकर मक्का, चारा ज्वार और तिल के बीज।',
  },
  'seo.gscVerification': '',
  'analytics.gaId': '',
};

const SECRET_PATHS: Partial<Record<SettingKey, string[]>> = { smtp: ['password'] };

export async function getSettings(): Promise<Settings> {
  return cache.wrap('settings', 60_000, async () => {
    const rows = await prisma.setting.findMany();
    const out: Settings = structuredClone(SETTING_DEFAULTS);
    for (const row of rows) {
      if (!(row.key in out)) continue;
      const key = row.key as SettingKey;
      let value = row.value as unknown;
      const def = SETTING_DEFAULTS[key];
      if (def && typeof def === 'object' && !Array.isArray(def) && value && typeof value === 'object' && !Array.isArray(value)) {
        value = { ...def, ...(value as object) };
      }
      for (const p of SECRET_PATHS[key] ?? []) {
        const obj = value as Record<string, string>;
        if (obj && typeof obj[p] === 'string') obj[p] = decrypt(obj[p]);
      }
      (out as unknown as Record<string, unknown>)[key] = value;
    }
    return out;
  });
}

export async function updateSettings(patch: Partial<Settings>): Promise<void> {
  const current = await getSettings();
  for (const [k, v] of Object.entries(patch)) {
    const key = k as SettingKey;
    if (!(key in SETTING_DEFAULTS)) continue;
    let value = structuredClone(v) as unknown;
    const secrets = SECRET_PATHS[key] ?? [];
    for (const p of secrets) {
      const obj = value as Record<string, string>;
      // empty password in a patch means "keep the existing one"
      const existing = (current[key] as unknown as Record<string, string>)[p] ?? '';
      const plain = obj[p] === undefined || obj[p] === '' ? existing : obj[p];
      obj[p] = plain ? encrypt(plain) : '';
    }
    await prisma.setting.upsert({
      where: { key },
      create: { key, value: value as object, isSecret: secrets.length > 0 },
      update: { value: value as object, isSecret: secrets.length > 0 },
    });
  }
  cache.clear();
}

/** Settings for the admin form: secrets replaced by a flag. */
export async function getSettingsForAdmin() {
  const s = structuredClone(await getSettings());
  const hasPassword = !!s.smtp.password;
  s.smtp.password = '';
  return { settings: s, smtpPasswordSet: hasPassword };
}

export async function publicSettings(lang: Lang): Promise<SiteSettingsPublic> {
  const s = await getSettings();
  const media = s['brand.logoMediaId'] ? await loadMediaMap([s['brand.logoMediaId']]) : new Map();
  const logo = s['brand.logoMediaId'] ? media.get(s['brand.logoMediaId']) : null;
  return {
    companyName: s['company.name'],
    tagline: t(s['company.tagline'], lang),
    secondaryTagline: t(s['company.secondaryTagline'], lang),
    phone: s['contact.phone'],
    whatsapp: s['contact.whatsapp'] || s['contact.phone'],
    email: s['contact.email'],
    address: t(s['contact.address'], lang),
    mapUrl: s['contact.mapUrl'],
    mapEmbedUrl: s['contact.mapEmbedUrl'],
    social: s['social.links'] || {},
    showPrices: !!s['prices.show'],
    currency: s['prices.currency'] || 'INR',
    gaId: s['analytics.gaId'] || '',
    logo: logo ? imageDTO(logo, lang, s['company.name']) : null,
  };
}
