/** Small helpers and shared translations for the seed data. Telugu and Hindi should be reviewed by a native speaker. */
export type T3 = { en: string; te: string; hi: string };
export const t3 = (en: string, te: string, hi: string): T3 => ({ en, te, hi });

export const W = {
  days: t3('days', 'రోజులు', 'दिन'),
  cm: t3('cm', 'సెం.మీ.', 'सेमी'),
  ft: t3('feet', 'అడుగులు', 'फ़ीट'),
  medium: t3('Medium', 'మధ్యస్థ', 'मध्यम'),
  tall: t3('Tall', 'పొడవైన', 'लंबे'),
  mediumTall: t3('Medium tall', 'మధ్యస్థ పొడవు', 'मध्यम लंबे'),
  strong: t3('strong', 'బలమైనవి', 'मज़बूत'),
  allSoils: t3('Suitable for all soils', 'అన్ని నేలలకు అనుకూలం', 'सभी मिट्टियों के लिए उपयुक्त'),
  specialRabi: t3('Special for Rabi', 'రబీకి ప్రత్యేకం', 'रबी के लिए विशेष'),
  blastBph: t3('Tolerant to Blast & BPH', 'అగ్గి తెగులు (బ్లాస్ట్) & దోమపోటు (BPH)ను తట్టుకుంటుంది', 'ब्लास्ट और भूरा फुदका (BPH) के प्रति सहनशील'),
  boiledRice: t3('Boiled rice', 'ఉప్పుడు బియ్యం (బాయిల్డ్ రైస్)', 'उबले चावल (बॉयल्ड राइस)'),
  leafDark: t3('Dark green broad leaves', 'ముదురు ఆకుపచ్చ వెడల్పాటి ఆకులు', 'गहरी हरी चौड़ी पत्तियाँ'),
  leafLight: t3('Light green broad leaves', 'లేత ఆకుపచ్చ వెడల్పాటి ఆకులు', 'हल्की हरी चौड़ी पत्तियाँ'),
  leafGreen: t3('Green broad leaves', 'ఆకుపచ్చ వెడల్పాటి ఆకులు', 'हरी चौड़ी पत्तियाँ'),
  yieldMS: t3('High yield, medium slender grains with more weight', 'అధిక దిగుబడి, ఎక్కువ బరువు గల మధ్యస్థ సన్న గింజలు', 'अधिक उपज, अधिक वज़न वाले मध्यम पतले दाने'),
  yieldLS: t3('High yield, long slender grains with more weight', 'అధిక దిగుబడి, ఎక్కువ బరువు గల పొడవైన సన్న గింజలు', 'अधिक उपज, अधिक वज़न वाले लंबे पतले दाने'),
  yieldHigh: t3('High yield', 'అధిక దిగుబడి', 'अधिक उपज'),
};

export const TAGLINES = {
  premiumPaddy: t3('Strong Fields, Golden Harvests', 'బలమైన పొలాలు, బంగారు పంటలు', 'मज़बूत खेत, सुनहरी फसल'),
  shortDuration: t3(
    'Superior grain quality – higher yield in short duration',
    'ఉన్నత గింజ నాణ్యత – తక్కువ కాలంలో అధిక దిగుబడి',
    'बेहतर दाना गुणवत्ता – कम समय में अधिक उपज',
  ),
  higherYield: t3(
    'Higher yield – superior grain quality for all seasons',
    'అధిక దిగుబడి – అన్ని సీజన్లకు ఉన్నత గింజ నాణ్యత',
    'अधिक उपज – सभी मौसमों के लिए बेहतर दाना गुणवत्ता',
  ),
  maize: t3('High yielding hybrid maize – Innovation in Agriculture', 'అధిక దిగుబడినిచ్చే హైబ్రిడ్ మొక్కజొన్న – వ్యవసాయంలో ఆవిష్కరణ', 'अधिक उपज देने वाला संकर मक्का – कृषि में नवाचार'),
  rocket: t3('High tillering hybrid paddy with high yield potential', 'అధిక పిలకలు, అధిక దిగుబడి సామర్థ్యం గల హైబ్రిడ్ వరి', 'अधिक कल्ले और अधिक उपज क्षमता वाला संकर धान'),
  greenGrass: t3('Multi-cut fodder jowar for juicy green fodder', 'రసవంతమైన పచ్చి మేత కోసం మల్టీ-కట్ పశుగ్రాస జొన్న', 'रसीले हरे चारे के लिए मल्टी-कट चारा ज्वार'),
  swetha: t3('High yielding white sesamum', 'అధిక దిగుబడినిచ్చే తెల్ల నువ్వులు', 'अधिक उपज देने वाले सफ़ेद तिल'),
};
