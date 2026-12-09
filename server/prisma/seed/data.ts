import { t3, TAGLINES, W, type T3 } from './i18n';
import type { FieldType, SpecData } from '@arka/shared';

export interface SeedField {
  key: string;
  type: FieldType;
  label: T3;
  unit?: T3;
  showOnCard?: boolean;
  isFilterable?: boolean;
  isComparable?: boolean;
  options?: { key: string; label: T3 }[];
}

export interface SeedCategory {
  slug: string;
  name: T3;
  sideLabel: T3;
  description: T3;
  accentColor: string;
  image: string;
  fields: SeedField[];
}

type SpecText = { text?: string; items?: string[]; qualifier?: string; note?: string };
export type SeedSpec = { data?: SpecData; text?: { en?: SpecText; te?: SpecText; hi?: SpecText } };

export interface SeedProduct {
  slug: string;
  category: string;
  name: string;
  alias?: T3;
  tagline: T3;
  accentColor: string;
  image: string;
  featured?: boolean;
  packs: { quantity: number; unit: 'KG' | 'G' }[];
  badges: string[];
  specs: Record<string, SeedSpec>;
}

/* ---------- value helpers ---------- */
const txt = (v: T3): SeedSpec => ({ text: { en: { text: v.en }, te: { text: v.te }, hi: { text: v.hi } } });
const list = (items: T3[]): SeedSpec => ({
  text: { en: { items: items.map((i) => i.en) }, te: { items: items.map((i) => i.te) }, hi: { items: items.map((i) => i.hi) } },
});
const range = (min: number, max: number, qualifier?: T3, note?: T3): SeedSpec => ({
  data: { min, max },
  text: {
    en: { qualifier: qualifier?.en, note: note?.en },
    te: { qualifier: qualifier?.te, note: note?.te },
    hi: { qualifier: qualifier?.hi, note: note?.hi },
  },
});
const days = (min: number, max: number): SeedSpec => ({ data: { all: { min, max } } });
const seasonDays = (k: [number, number] | null, r: [number, number] | null): SeedSpec => ({
  data: { ...(k ? { kharif: { min: k[0], max: k[1] } } : {}), ...(r ? { rabi: { min: r[0], max: r[1] } } : {}) },
});
const seasons = (kharif: boolean, rabi: boolean, note?: T3): SeedSpec => ({
  data: { kharif, rabi },
  text: note ? { en: { note: note.en }, te: { note: note.te }, hi: { note: note.hi } } : undefined,
});
const opt = (option: string): SeedSpec => ({ data: { option } });

/* ---------- shared field definitions ---------- */
const grainTypeOptions = [
  { key: 'super_fine', label: t3('Super Fine', 'సూపర్ ఫైన్', 'सुपर फाइन') },
  { key: 'medium_slender', label: t3('Medium Slender', 'మధ్యస్థ సన్న', 'मध्यम पतला') },
  { key: 'long_slender', label: t3('Long Slender', 'పొడవైన సన్న', 'लंबा पतला') },
  { key: 'long_bold', label: t3('Long Bold', 'పొడవైన లావు', 'लंबा मोटा') },
];

const F = {
  duration: (): SeedField => ({ key: 'crop_duration', type: 'SEASON_DURATION', label: t3('Crop Duration', 'పంట కాలం', 'फसल अवधि'), unit: W.days, showOnCard: true, isFilterable: true }),
  grainType: (): SeedField => ({ key: 'grain_type', type: 'SELECT', label: t3('Grain Type', 'గింజ రకం', 'दाने का प्रकार'), showOnCard: true, isFilterable: true, options: grainTypeOptions }),
  plantHeight: (unit: T3 = W.cm): SeedField => ({ key: 'plant_height', type: 'RANGE', label: t3('Plant Height', 'మొక్క ఎత్తు', 'पौधे की ऊँचाई'), unit }),
  seasons: (label = t3('Season', 'సీజన్', 'मौसम')): SeedField => ({ key: 'seasons', type: 'SEASONS', label, isFilterable: true }),
};

/* ---------- categories & templates ---------- */
export const CATEGORIES: SeedCategory[] = [
  {
    slug: 'improved-paddy',
    name: t3('Improved Paddy', 'మెరుగైన వరి', 'उन्नत धान'),
    sideLabel: t3('IMPROVED PADDY', 'మెరుగైన వరి', 'उन्नत धान'),
    description: t3(
      'High-yielding improved paddy varieties – super fine, medium slender and long slender grains for Kharif and Rabi, tolerant to Blast & BPH.',
      'అధిక దిగుబడినిచ్చే మెరుగైన వరి రకాలు – ఖరీఫ్ మరియు రబీ కోసం సూపర్ ఫైన్, మధ్యస్థ సన్న మరియు పొడవైన సన్న గింజలు; అగ్గి తెగులు & దోమపోటును తట్టుకుంటాయి.',
      'अधिक उपज देने वाली उन्नत धान किस्में – खरीफ और रबी के लिए सुपर फाइन, मध्यम पतले और लंबे पतले दाने; ब्लास्ट और BPH के प्रति सहनशील।',
    ),
    accentColor: '#1f5e2e',
    image: 'cat-paddy',
    fields: [
      F.duration(),
      F.grainType(),
      F.plantHeight(),
      { key: 'leaf_character', type: 'TEXT', label: t3('Leaf Character', 'ఆకు లక్షణం', 'पत्ती का प्रकार') },
      { key: 'tillers', type: 'RANGE', label: t3('Tillers', 'పిలకలు', 'कल्ले'), unit: t3('effective tillers', 'ప్రభావవంతమైన పిలకలు', 'प्रभावी कल्ले') },
      { key: 'grains_per_panicle', type: 'RANGE', label: t3('Grains / Panicle', 'గింజలు / కంకి', 'दाने / बाली'), unit: t3('grains', 'గింజలు', 'दाने') },
      { key: 'suitability', type: 'SEASONS', label: t3('Suitability', 'అనుకూలత', 'उपयुक्तता'), showOnCard: true, isFilterable: true },
      { key: 'disease_tolerance', type: 'TEXT', label: t3('Diseases', 'తెగుళ్లు', 'रोग') },
      { key: 'yield', type: 'LONGTEXT', label: t3('Yield', 'దిగుబడి', 'उपज') },
      { key: 'best_for', type: 'TEXT', label: t3('Best For', 'దేనికి ఉత్తమం', 'किसके लिए उत्तम') },
    ],
  },
  {
    slug: 'hybrid-paddy',
    name: t3('Hybrid Paddy', 'హైబ్రిడ్ వరి', 'संकर धान'),
    sideLabel: t3('HYBRID PADDY', 'హైబ్రిడ్ వరి', 'संकर धान'),
    description: t3(
      'Hybrid paddy with high tillering and high yield potential, tolerant to major pests and diseases.',
      'అధిక పిలకలు మరియు అధిక దిగుబడి సామర్థ్యం గల హైబ్రిడ్ వరి; ప్రధాన పురుగులు మరియు తెగుళ్లను తట్టుకుంటుంది.',
      'अधिक कल्ले और अधिक उपज क्षमता वाला संकर धान; प्रमुख कीटों और रोगों के प्रति सहनशील।',
    ),
    accentColor: '#5a1a1f',
    image: 'rocket-369',
    fields: [
      F.duration(),
      F.seasons(),
      F.plantHeight(),
      { key: 'panicle_length', type: 'RANGE', label: t3('Panicle Length', 'కంకి పొడవు', 'बाली की लंबाई'), unit: W.cm },
      { ...F.grainType(), showOnCard: true },
      { key: 'pests_diseases', type: 'TEXT', label: t3('Pests & Diseases', 'పురుగులు & తెగుళ్లు', 'कीट और रोग') },
      { key: 'special_features', type: 'LIST', label: t3('Special Features', 'ప్రత్యేక లక్షణాలు', 'विशेष गुण') },
    ],
  },
  {
    slug: 'hybrid-maize',
    name: t3('Hybrid Maize', 'హైబ్రిడ్ మొక్కజొన్న', 'संकर मक्का'),
    sideLabel: t3('HYBRID MAIZE', 'హైబ్రిడ్ మొక్కజొన్న', 'संकर मक्का'),
    description: t3(
      'High-yielding hybrid maize with wide adaptability for Kharif and Rabi – uniform cobs, bold grains and stay-green foliage for cattle feed.',
      'ఖరీఫ్ మరియు రబీకి విస్తృత అనుకూలత గల అధిక దిగుబడి హైబ్రిడ్ మొక్కజొన్న – ఏకరీతి కండెలు, బలమైన గింజలు, పశుగ్రాసానికి పచ్చగా ఉండే ఆకులు.',
      'खरीफ और रबी के लिए व्यापक अनुकूलता वाला अधिक उपज संकर मक्का – एक समान भुट्टे, मोटे दाने और पशु चारे के लिए हरी पत्तियाँ।',
    ),
    accentColor: '#c62f2f',
    image: 'cat-maize',
    fields: [
      { ...F.duration(), label: t3('Crop Duration', 'పంట కాలం', 'फसल अवधि') },
      { ...F.plantHeight(), showOnCard: true },
      { key: 'stalk_foliage', type: 'LONGTEXT', label: t3('Stalk & Foliage', 'కాండం & ఆకులు', 'तना और पत्तियाँ') },
      { key: 'cob_shank', type: 'LONGTEXT', label: t3('Cob Shape & Shank', 'కండె ఆకారం & కాడ', 'भुट्टे का आकार और डंठल') },
      { key: 'grain_colour_texture', type: 'TEXT', label: t3('Grain Colour & Texture', 'గింజ రంగు & ఆకృతి', 'दाने का रंग और बनावट'), showOnCard: true },
      { key: 'specific_features', type: 'LIST', label: t3('Specific Features', 'ప్రత్యేక లక్షణాలు', 'विशेष गुण') },
      F.seasons(t3('Cultivation Period', 'సాగు కాలం', 'खेती का मौसम')),
    ],
  },
  {
    slug: 'fodder-jowar',
    name: t3('Fodder Jowar', 'పశుగ్రాస జొన్న', 'चारा ज्वार'),
    sideLabel: t3('FODDER JOWAR', 'పశుగ్రాస జొన్న', 'चारा ज्वार'),
    description: t3(
      'Multi-cut fodder jowar hybrids for juicy, palatable green fodder throughout the season.',
      'సీజన్ మొత్తం రసవంతమైన, రుచికరమైన పచ్చి మేత కోసం మల్టీ-కట్ పశుగ్రాస జొన్న హైబ్రిడ్‌లు.',
      'पूरे मौसम रसीले और स्वादिष्ट हरे चारे के लिए मल्टी-कट चारा ज्वार संकर।',
    ),
    accentColor: '#d9831f',
    image: 'cat-jowar',
    fields: [
      { key: 'fodder_type', type: 'TEXT', label: t3('Type', 'రకం', 'प्रकार'), showOnCard: true },
      { key: 'seed_colour', type: 'TEXT', label: t3('Seed Colour', 'విత్తన రంగు', 'बीज का रंग'), showOnCard: true },
      { key: 'key_features', type: 'LIST', label: t3('Key Features', 'ముఖ్య లక్షణాలు', 'मुख्य गुण') },
    ],
  },
  {
    slug: 'sesamum',
    name: t3('Sesamum', 'నువ్వులు', 'तिल'),
    sideLabel: t3('SESAMUM', 'నువ్వులు', 'तिल'),
    description: t3(
      'High-yielding white sesamum with wide adaptability and moderate tolerance to moisture stress.',
      'విస్తృత అనుకూలత మరియు తేమ ఒత్తిడిని మధ్యస్థంగా తట్టుకునే అధిక దిగుబడి తెల్ల నువ్వులు.',
      'व्यापक अनुकूलता और नमी की कमी को मध्यम रूप से सहने वाले अधिक उपज सफ़ेद तिल।',
    ),
    accentColor: '#2e7d32',
    image: 'cat-sesamum',
    fields: [
      F.duration(),
      { ...F.plantHeight(W.ft), showOnCard: true },
      { key: 'seed_colour', type: 'TEXT', label: t3('Seed Colour & Texture', 'విత్తన రంగు & ఆకృతి', 'बीज का रंग और बनावट'), showOnCard: true },
      { key: 'specific_features', type: 'LIST', label: t3('Specific Features', 'ప్రత్యేక లక్షణాలు', 'विशेष गुण') },
      F.seasons(),
    ],
  },
];

/** Global fields: available on every category, shown only when a product has a value. */
export const GLOBAL_FIELDS: SeedField[] = [
  { key: 'seed_rate', type: 'TEXT', label: t3('Seed Rate', 'విత్తన మోతాదు', 'बीज दर') },
  { key: 'sowing_time', type: 'TEXT', label: t3('Sowing Time', 'విత్తే సమయం', 'बुवाई का समय') },
  { key: 'recommended_states', type: 'TEXT', label: t3('Recommended States', 'సిఫార్సు చేసిన రాష్ట్రాలు', 'अनुशंसित राज्य') },
  { key: 'video_url', type: 'URL', label: t3('Video', 'వీడియో', 'वीडियो'), isComparable: false },
];

export const BADGES = [
  { key: 'high_yield', label: t3('High Yield', 'అధిక దిగుబడి', 'अधिक उपज'), icon: 'trending' },
  { key: 'better_growth', label: t3('Better Growth', 'మెరుగైన పెరుగుదల', 'बेहतर बढ़वार'), icon: 'sprout' },
  { key: 'pure_seed', label: t3('Pure Seed', 'స్వచ్ఛమైన విత్తనం', 'शुद्ध बीज'), icon: 'seed' },
  { key: 'disease_resistant', label: t3('Disease Tolerant', 'తెగుళ్లను తట్టుకుంటుంది', 'रोग सहनशील'), icon: 'shield' },
];

/* ---------- products (from the brochure) ---------- */
const TEN_KG = [{ quantity: 10, unit: 'KG' as const }];
const ALL_BADGES = ['high_yield', 'better_growth', 'pure_seed', 'disease_resistant'];
const PADDY_BADGES = ['high_yield', 'pure_seed', 'disease_resistant'];

function paddy(o: {
  dur: SeedSpec;
  grain: string;
  height: [number, number];
  leaf: T3;
  tillers: [number, number];
  strong?: boolean;
  grains: [number, number];
  rabiOnly?: boolean;
  yieldText: T3;
  boiled?: boolean;
}): Record<string, SeedSpec> {
  return {
    crop_duration: o.dur,
    grain_type: opt(o.grain),
    plant_height: range(o.height[0], o.height[1], W.medium),
    leaf_character: txt(o.leaf),
    tillers: range(o.tillers[0], o.tillers[1], undefined, o.strong ? W.strong : undefined),
    grains_per_panicle: range(o.grains[0], o.grains[1]),
    suitability: o.rabiOnly ? seasons(false, true, W.specialRabi) : seasons(true, true, W.allSoils),
    disease_tolerance: txt(W.blastBph),
    yield: txt(o.yieldText),
    ...(o.boiled ? { best_for: txt(W.boiledRice) } : {}),
  };
}

const typeA = { dur: days(130, 135), grain: 'medium_slender', height: [95, 100] as [number, number], leaf: W.leafDark, tillers: [22, 25] as [number, number], grains: [350, 370] as [number, number], yieldText: W.yieldMS };

export const PRODUCTS: SeedProduct[] = [
  { slug: 'arka-1638', category: 'improved-paddy', name: 'Arka 1638', tagline: TAGLINES.premiumPaddy, accentColor: '#1d3f73', image: 'arka-1638-v2', featured: true, packs: TEN_KG, badges: ALL_BADGES, specs: paddy(typeA) },
  { slug: 'gouri-18', category: 'improved-paddy', name: 'Gouri 18', tagline: TAGLINES.premiumPaddy, accentColor: '#138a7a', image: 'gouri-18-v2', packs: TEN_KG, badges: ALL_BADGES, specs: paddy(typeA) },
  {
    slug: 'puja-36', category: 'improved-paddy', name: 'Puja 36', tagline: TAGLINES.premiumPaddy, accentColor: '#c8184a', image: 'puja-36-v2', packs: TEN_KG, badges: ALL_BADGES,
    specs: paddy({ dur: days(130, 135), grain: 'medium_slender', height: [90, 95], leaf: W.leafLight, tillers: [19, 20], strong: true, grains: [280, 320], yieldText: W.yieldMS }),
  },
  {
    slug: 'jo-d10', category: 'improved-paddy', name: 'JO D10', tagline: TAGLINES.shortDuration, accentColor: '#d0263a', image: 'jo-d10-v2', packs: TEN_KG, badges: PADDY_BADGES,
    specs: paddy({ dur: days(110, 115), grain: 'long_slender', height: [90, 95], leaf: W.leafLight, tillers: [19, 20], strong: true, grains: [230, 250], yieldText: W.yieldLS, boiled: true }),
  },
  {
    slug: '3d-10', category: 'improved-paddy', name: '3D 10', tagline: TAGLINES.shortDuration, accentColor: '#2f8fd0', image: '3d-10-v2', packs: TEN_KG, badges: PADDY_BADGES,
    specs: paddy({ dur: days(115, 120), grain: 'long_slender', height: [90, 95], leaf: W.leafLight, tillers: [19, 20], strong: true, grains: [230, 250], yieldText: W.yieldLS, boiled: true }),
  },
  {
    slug: 'samrat', category: 'improved-paddy', name: 'Samrat', tagline: TAGLINES.shortDuration, accentColor: '#23245e', image: 'samrat', packs: TEN_KG, badges: PADDY_BADGES,
    specs: paddy({ dur: days(130, 135), grain: 'long_slender', height: [85, 90], leaf: W.leafGreen, tillers: [18, 19], grains: [220, 230], yieldText: W.yieldLS, boiled: true }),
  },
  {
    slug: 'jai-sri-ram-01', category: 'improved-paddy', name: 'Jai Sri Ram - 01', tagline: TAGLINES.premiumPaddy, accentColor: '#5b2a86', image: 'jai-sri-ram-01-v2', featured: true, packs: TEN_KG, badges: ALL_BADGES,
    specs: paddy({ dur: days(135, 140), grain: 'super_fine', height: [90, 95], leaf: W.leafGreen, tillers: [18, 19], grains: [250, 280], yieldText: W.yieldHigh }),
  },
  {
    slug: 'sri-101', category: 'improved-paddy', name: 'SRI 101', tagline: TAGLINES.premiumPaddy, accentColor: '#8e1b24', image: 'sri-101-v2', packs: TEN_KG, badges: ALL_BADGES,
    specs: paddy({ dur: days(130, 135), grain: 'super_fine', height: [90, 95], leaf: W.leafGreen, tillers: [18, 19], grains: [250, 280], yieldText: W.yieldHigh }),
  },
  {
    slug: 'janaki-ram-01', category: 'improved-paddy', name: 'Janaki Ram - 01', tagline: TAGLINES.higherYield, accentColor: '#e5532d', image: 'janaki-ram-01', packs: TEN_KG, badges: PADDY_BADGES,
    specs: paddy({ dur: days(110, 120), grain: 'medium_slender', height: [95, 100], leaf: W.leafDark, tillers: [22, 25], grains: [280, 330], rabiOnly: true, yieldText: W.yieldMS }),
  },
  {
    slug: 'arka-aman-super', category: 'improved-paddy', name: 'Arka Aman Super', alias: t3('Arka Aman Super', 'ఆర్కా అమన్ సూపర్', 'अर्का अमन सुपर'), tagline: TAGLINES.higherYield, accentColor: '#1e7a3c', image: 'arka-aman-super', packs: TEN_KG, badges: PADDY_BADGES,
    specs: paddy(typeA),
  },
  {
    slug: 'rnr-15048', category: 'improved-paddy', name: 'RNR 15048', alias: t3('Telangana Sona', 'తెలంగాణ సోనా', 'तेलंगाना सोना'), tagline: TAGLINES.premiumPaddy, accentColor: '#173d2a', image: 'rnr-15048-v2', featured: true, packs: TEN_KG, badges: ALL_BADGES,
    specs: paddy({ dur: seasonDays([130, 135], [120, 125]), grain: 'long_slender', height: [90, 95], leaf: W.leafLight, tillers: [19, 20], strong: true, grains: [230, 250], yieldText: W.yieldLS, boiled: true }),
  },
  {
    slug: 'sun-poorna-22', category: 'improved-paddy', name: 'Sun Poorna - 22', tagline: TAGLINES.higherYield, accentColor: '#c2185b', image: 'sun-poorna-22', featured: true, packs: TEN_KG, badges: PADDY_BADGES,
    specs: paddy({ dur: days(130, 135), grain: 'medium_slender', height: [90, 95], leaf: W.leafLight, tillers: [19, 20], strong: true, grains: [280, 320], yieldText: W.yieldMS }),
  },
  {
    slug: 'rocket-369', category: 'hybrid-paddy', name: 'Rocket 369', tagline: TAGLINES.rocket, accentColor: '#5a1a1f', image: 'rocket-369', featured: true, packs: [{ quantity: 3, unit: 'KG' }], badges: ['high_yield', 'pure_seed', 'disease_resistant'],
    specs: {
      crop_duration: days(135, 140),
      seasons: seasons(true, true),
      plant_height: range(120, 125, W.medium),
      panicle_length: range(28, 30),
      grain_type: opt('long_bold'),
      pests_diseases: txt(t3('Tolerant to major pests and diseases', 'ప్రధాన పురుగులు మరియు తెగుళ్లను తట్టుకుంటుంది', 'प्रमुख कीटों और रोगों के प्रति सहनशील')),
      special_features: list([t3('High tillering', 'అధిక పిలకలు', 'अधिक कल्ले'), t3('High yield potential', 'అధిక దిగుబడి సామర్థ్యం', 'अधिक उपज क्षमता')]),
    },
  },
  {
    slug: 'arka-3366', category: 'hybrid-maize', name: 'Arka 3366', tagline: TAGLINES.maize, accentColor: '#d32f3a', image: 'arka-3366-v2', packs: [{ quantity: 4, unit: 'KG' }], badges: ['high_yield', 'pure_seed'],
    specs: {
      crop_duration: seasonDays([110, 115], [115, 120]),
      plant_height: range(250, 260, W.tall),
      stalk_foliage: txt(t3('Medium thick stalks with dark green, semi-erect foliage', 'మధ్యస్థ మందం కాండాలు, ముదురు ఆకుపచ్చ పాక్షికంగా నిటారుగా ఉండే ఆకులు', 'मध्यम मोटे तने, गहरी हरी अर्ध-सीधी पत्तियाँ')),
      cob_shank: txt(t3('Uniform size cobs, thin white shank and regular kernel rows', 'ఏకరీతి పరిమాణ కండెలు, సన్నని తెల్ల కాడ మరియు క్రమమైన గింజ వరుసలు', 'एक समान आकार के भुट्टे, पतला सफ़ेद डंठल और नियमित दाने की कतारें')),
      grain_colour_texture: txt(t3('Orange semi-flint grains', 'నారింజ రంగు సెమీ-ఫ్లింట్ గింజలు', 'नारंगी सेमी-फ्लिंट दाने')),
      specific_features: list([
        t3('High yield potential', 'అధిక దిగుబడి సామర్థ్యం', 'अधिक उपज क्षमता'),
        t3('Wider adaptability', 'విస్తృత అనుకూలత', 'व्यापक अनुकूलता'),
        t3('Suitable for both Kharif & Rabi', 'ఖరీఫ్ & రబీ రెండింటికీ అనుకూలం', 'खरीफ और रबी दोनों के लिए उपयुक्त'),
        t3('Withstands moisture stress moderately', 'తేమ ఒత్తిడిని మధ్యస్థంగా తట్టుకుంటుంది', 'नमी की कमी को मध्यम रूप से सहन करता है'),
        t3('Tolerant to biotic stresses', 'జీవ సంబంధ ఒత్తిళ్లను తట్టుకుంటుంది', 'जैविक तनावों के प्रति सहनशील'),
        t3('Leaves stay green till harvest – suitable for cattle feed', 'కోత వరకు ఆకులు పచ్చగా ఉంటాయి – పశుగ్రాసానికి అనుకూలం', 'कटाई तक पत्तियाँ हरी रहती हैं – पशु चारे के लिए उपयुक्त'),
      ]),
      seasons: seasons(true, true),
    },
  },
  {
    slug: 'arka-333', category: 'hybrid-maize', name: 'Arka 333', tagline: TAGLINES.maize, accentColor: '#1f4d2b', image: 'arka-333-v2', packs: [{ quantity: 4, unit: 'KG' }], badges: ['high_yield', 'pure_seed'],
    specs: {
      crop_duration: seasonDays([110, 115], [115, 120]),
      plant_height: range(250, 260, W.tall),
      stalk_foliage: txt(t3('Medium, semi-erect to erect green foliage; predominantly purple silks', 'మధ్యస్థ, పాక్షికంగా నిటారు నుండి నిటారైన ఆకుపచ్చ ఆకులు; ఎక్కువగా ఊదా రంగు పీచు', 'मध्यम, अर्ध-सीधी से सीधी हरी पत्तियाँ; मुख्यतः बैंगनी रेशे')),
      cob_shank: txt(t3('Conico-cylindrical cobs, thin white shank with compact grain filling', 'శంఖు-స్తూపాకార కండెలు, సన్నని తెల్ల కాడ, గట్టిగా నిండిన గింజలు', 'शंक्वाकार-बेलनाकार भुट्टे, पतला सफ़ेद डंठल और ठोस दाना भराव')),
      grain_colour_texture: txt(t3('Medium to dark orange / light yellow semi-dent grains', 'మధ్యస్థ నుండి ముదురు నారింజ / లేత పసుపు సెమీ-డెంట్ గింజలు', 'मध्यम से गहरे नारंगी / हल्के पीले सेमी-डेंट दाने')),
      specific_features: list([
        t3('High yield potential', 'అధిక దిగుబడి సామర్థ్యం', 'अधिक उपज क्षमता'),
        t3('Wider adaptability', 'విస్తృత అనుకూలత', 'व्यापक अनुकूलता'),
        t3('Erect canopy', 'నిటారైన పందిరి', 'सीधी छतरी'),
        t3('Tolerant to biotic stresses', 'జీవ సంబంధ ఒత్తిళ్లను తట్టుకుంటుంది', 'जैविक तनावों के प्रति सहनशील'),
      ]),
      seasons: seasons(true, true),
    },
  },
  {
    slug: 'arka-6660', category: 'hybrid-maize', name: 'Arka 6660', tagline: TAGLINES.maize, accentColor: '#2a3f9e', image: 'arka-6660-v2', featured: true, packs: [{ quantity: 4, unit: 'KG' }], badges: ['high_yield', 'pure_seed'],
    specs: {
      crop_duration: seasonDays([110, 115], [115, 120]),
      plant_height: range(240, 250, W.mediumTall),
      stalk_foliage: txt(t3('Medium green, erect foliage that stays green till harvest – suitable for cattle feed', 'మధ్యస్థ ఆకుపచ్చ, నిటారైన ఆకులు కోత వరకు పచ్చగా ఉంటాయి – పశుగ్రాసానికి అనుకూలం', 'मध्यम हरी, सीधी पत्तियाँ जो कटाई तक हरी रहती हैं – पशु चारे के लिए उपयुक्त')),
      cob_shank: txt(t3('Uniform size cylindrical cobs, red shank with compact grain filling', 'ఏకరీతి పరిమాణ స్తూపాకార కండెలు, ఎరుపు కాడ, గట్టిగా నిండిన గింజలు', 'एक समान आकार के बेलनाकार भुट्टे, लाल डंठल और ठोस दाना भराव')),
      grain_colour_texture: txt(t3('Orange-yellow semi-flint grains with medium bold kernels', 'మధ్యస్థ లావు గింజలతో నారింజ-పసుపు సెమీ-ఫ్లింట్ గింజలు', 'मध्यम मोटे दानों के साथ नारंगी-पीले सेमी-फ्लिंट दाने')),
      specific_features: list([
        t3('High yield potential', 'అధిక దిగుబడి సామర్థ్యం', 'अधिक उपज क्षमता'),
        t3('Wider adaptability', 'విస్తృత అనుకూలత', 'व्यापक अनुकूलता'),
        t3('Erect canopy', 'నిటారైన పందిరి', 'सीधी छतरी'),
        t3('Suitable for high density planting', 'అధిక సాంద్రత నాటడానికి అనుకూలం', 'सघन बुवाई के लिए उपयुक्त'),
        t3('Tolerant to biotic stresses', 'జీవ సంబంధ ఒత్తిళ్లను తట్టుకుంటుంది', 'जैविक तनावों के प्रति सहनशील'),
      ]),
      seasons: seasons(true, true),
    },
  },
  {
    slug: 'arka-green-grass', category: 'fodder-jowar', name: 'Arka Green Grass', tagline: TAGLINES.greenGrass, accentColor: '#e08a1e', image: 'arka-green-grass-v2', featured: true, packs: [{ quantity: 5, unit: 'KG' }], badges: ['high_yield', 'pure_seed'],
    specs: {
      fodder_type: txt(t3('Multi-cut SSG (sorghum-sudan grass) hybrid', 'మల్టీ-కట్ SSG (జొన్న-సూడాన్ గడ్డి) హైబ్రిడ్', 'मल्टी-कट SSG (ज्वार-सूडान घास) संकर')),
      seed_colour: txt(t3('Red seeded', 'ఎరుపు విత్తనాలు', 'लाल बीज')),
      key_features: list([
        t3('Good green fodder yield compared to others', 'ఇతర రకాలతో పోలిస్తే మంచి పచ్చి మేత దిగుబడి', 'अन्य किस्मों की तुलना में अच्छी हरे चारे की उपज'),
        t3('Stays green with clean foliage', 'శుభ్రమైన ఆకులతో పచ్చగా ఉంటుంది', 'साफ़ पत्तियों के साथ हरा रहता है'),
        t3('Good quality fodder with palatability and juiciness', 'రుచికరమైన, రసవంతమైన నాణ్యమైన మేత', 'स्वादिष्ट और रसीला गुणवत्तापूर्ण चारा'),
        t3('Tolerant to major pests and diseases', 'ప్రధాన పురుగులు మరియు తెగుళ్లను తట్టుకుంటుంది', 'प्रमुख कीटों और रोगों के प्रति सहनशील'),
      ]),
    },
  },
  {
    slug: 'swetha-22', category: 'sesamum', name: 'Swetha 22', tagline: TAGLINES.swetha, accentColor: '#2e7d32', image: 'swetha-22', featured: true, packs: [{ quantity: 500, unit: 'G' }], badges: ['high_yield', 'pure_seed', 'disease_resistant'],
    specs: {
      // As printed in the brochure ("Kharif - 90-100 days" and "Suitable for Rabi") – to be confirmed with the company.
      crop_duration: seasonDays([90, 100], null),
      plant_height: range(4, 6, W.tall),
      seed_colour: txt(t3('White seeds', 'తెల్లని విత్తనాలు', 'सफ़ेद बीज')),
      specific_features: list([
        t3('High yield potential', 'అధిక దిగుబడి సామర్థ్యం', 'अधिक उपज क्षमता'),
        t3('Wider adaptability', 'విస్తృత అనుకూలత', 'व्यापक अनुकूलता'),
        t3('Suitable for Rabi', 'రబీకి అనుకూలం', 'रबी के लिए उपयुक्त'),
        t3('Withstands moisture stress moderately', 'తేమ ఒత్తిడిని మధ్యస్థంగా తట్టుకుంటుంది', 'नमी की कमी को मध्यम रूप से सहन करता है'),
        t3('Tolerant to biotic stresses', 'జీవ సంబంధ ఒత్తిళ్లను తట్టుకుంటుంది', 'जैविक तनावों के प्रति सहनशील'),
        t3('Leaves stay green till harvest', 'కోత వరకు ఆకులు పచ్చగా ఉంటాయి', 'कटाई तक पत्तियाँ हरी रहती हैं'),
      ]),
      seasons: seasons(true, true),
    },
  },
];
