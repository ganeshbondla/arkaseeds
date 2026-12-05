import type { Lang } from '@arka/shared';

/** Minimal strings used in server-rendered HTML and meta tags. */
export const UI: Record<Lang, Record<string, string>> = {
  en: {
    home: 'Home', seeds: 'Seeds', seedsWord: 'Seeds', allSeeds: 'All Seed Varieties', allSeedsDesc: 'Explore Arka Seeds varieties:',
    about: 'About Us', contact: 'Contact Us', contactDesc: 'Contact Arka Seeds:', phone: 'Phone', email: 'Email',
    categories: 'Our Seeds', featured: 'Featured Varieties', specification: 'Specification', packs: 'Pack sizes', related: 'Related Varieties',
    compare: 'Compare Varieties', compareDesc: 'Compare Arka Seeds varieties side by side.', notFound: 'Page not found',
  },
  te: {
    home: 'హోమ్', seeds: 'విత్తనాలు', seedsWord: 'విత్తనాలు', allSeeds: 'అన్ని విత్తన రకాలు', allSeedsDesc: 'ఆర్కా సీడ్స్ రకాలను చూడండి:',
    about: 'మా గురించి', contact: 'సంప్రదించండి', contactDesc: 'ఆర్కా సీడ్స్‌ను సంప్రదించండి:', phone: 'ఫోన్', email: 'ఇమెయిల్',
    categories: 'మా విత్తనాలు', featured: 'ప్రత్యేక రకాలు', specification: 'వివరాలు', packs: 'ప్యాక్ పరిమాణాలు', related: 'సంబంధిత రకాలు',
    compare: 'రకాలను పోల్చండి', compareDesc: 'ఆర్కా సీడ్స్ రకాలను పక్కపక్కనే పోల్చండి.', notFound: 'పేజీ కనబడలేదు',
  },
  hi: {
    home: 'होम', seeds: 'बीज', seedsWord: 'बीज', allSeeds: 'सभी बीज किस्में', allSeedsDesc: 'अर्का सीड्स की किस्में देखें:',
    about: 'हमारे बारे में', contact: 'संपर्क करें', contactDesc: 'अर्का सीड्स से संपर्क करें:', phone: 'फ़ोन', email: 'ईमेल',
    categories: 'हमारे बीज', featured: 'विशेष किस्में', specification: 'विवरण', packs: 'पैक आकार', related: 'संबंधित किस्में',
    compare: 'किस्मों की तुलना', compareDesc: 'अर्का सीड्स की किस्मों की साथ-साथ तुलना करें।', notFound: 'पेज नहीं मिला',
  },
};
