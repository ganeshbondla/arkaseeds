import { t3 } from './i18n';

/** Editable content blocks. "...Media" values are image names from seed/images, replaced with media ids when seeding. */
export const CONTENT = [
  {
    key: 'home.hero',
    type: 'hero',
    data: {
      eyebrow: t3('Arka Seeds · Medchal, Telangana', 'ఆర్కా సీడ్స్ · మేడ్చల్, తెలంగాణ', 'अर्का सीड्स · मेडचल, तेलंगाना'),
      title: t3('Quality Seeds for a Prosperous Tomorrow', 'సమృద్ధిగల రేపటి కోసం నాణ్యమైన విత్తనాలు', 'समृद्ध कल के लिए गुणवत्तापूर्ण बीज'),
      subtitle: t3(
        'High-yielding paddy, maize, fodder jowar and sesamum seeds for Kharif and Rabi – tolerant to major pests and diseases.',
        'ఖరీఫ్ మరియు రబీ కోసం అధిక దిగుబడినిచ్చే వరి, మొక్కజొన్న, పశుగ్రాస జొన్న మరియు నువ్వుల విత్తనాలు – ప్రధాన పురుగులు, తెగుళ్లను తట్టుకుంటాయి.',
        'खरीफ और रबी के लिए अधिक उपज देने वाले धान, मक्का, चारा ज्वार और तिल के बीज – प्रमुख कीटों और रोगों के प्रति सहनशील।',
      ),
      ctaPrimary: t3('Explore Seeds', 'విత్తనాలు చూడండి', 'बीज देखें'),
      ctaSecondary: t3('Call Us', 'కాల్ చేయండి', 'कॉल करें'),
      imageMedia: 'cat-paddy',
    },
  },
  {
    key: 'home.why',
    type: 'features',
    data: {
      title: t3('Why farmers choose Arka Seeds', 'రైతులు ఆర్కా సీడ్స్‌ను ఎందుకు ఎంచుకుంటారు', 'किसान अर्का सीड्स क्यों चुनते हैं'),
      items: [
        {
          icon: 'trending',
          title: t3('High Yield', 'అధిక దిగుబడి', 'अधिक उपज'),
          text: t3('More effective tillers, more grains per panicle and heavier grains.', 'ఎక్కువ ప్రభావవంతమైన పిలకలు, కంకికి ఎక్కువ గింజలు, బరువైన గింజలు.', 'अधिक प्रभावी कल्ले, प्रति बाली अधिक दाने और भारी दाने।'),
        },
        {
          icon: 'shield',
          title: t3('Disease Tolerant', 'తెగుళ్లను తట్టుకుంటాయి', 'रोग सहनशील'),
          text: t3('Paddy varieties tolerant to Blast & BPH; hybrids tolerant to major pests and diseases.', 'వరి రకాలు అగ్గి తెగులు & దోమపోటును తట్టుకుంటాయి; హైబ్రిడ్‌లు ప్రధాన పురుగులు, తెగుళ్లను తట్టుకుంటాయి.', 'धान की किस्में ब्लास्ट और BPH के प्रति सहनशील; संकर किस्में प्रमुख कीटों और रोगों के प्रति सहनशील।'),
        },
        {
          icon: 'seed',
          title: t3('Pure Quality Seed', 'స్వచ్ఛమైన నాణ్యమైన విత్తనం', 'शुद्ध गुणवत्तापूर्ण बीज'),
          text: t3('Premium quality seed, carefully processed and packed at our own facility.', 'మా సొంత కేంద్రంలో జాగ్రత్తగా ప్రాసెస్ చేసి ప్యాక్ చేసిన ప్రీమియం నాణ్యత విత్తనం.', 'हमारी अपनी इकाई में सावधानी से प्रोसेस और पैक किया गया प्रीमियम गुणवत्ता बीज।'),
        },
        {
          icon: 'calendar',
          title: t3('Kharif & Rabi', 'ఖరీఫ్ & రబీ', 'खरीफ और रबी'),
          text: t3('Varieties suitable for both seasons and for all soils.', 'రెండు సీజన్లకు మరియు అన్ని నేలలకు అనుకూలమైన రకాలు.', 'दोनों मौसमों और सभी मिट्टियों के लिए उपयुक्त किस्में।'),
        },
      ],
    },
  },
  {
    key: 'home.facility',
    type: 'feature',
    data: {
      title: t3('Our seed processing facility', 'మా విత్తన ప్రాసెసింగ్ కేంద్రం', 'हमारी बीज प्रसंस्करण इकाई'),
      text: t3(
        'Our seeds are processed, graded and packed at our facility in Dabirpur, Medchal, so every bag that reaches a farmer meets our quality standards.',
        'మా విత్తనాలను మేడ్చల్‌లోని దబీర్‌పూర్‌లో ఉన్న మా కేంద్రంలో ప్రాసెస్ చేసి, గ్రేడ్ చేసి, ప్యాక్ చేస్తాము – రైతుకు చేరే ప్రతి సంచి మా నాణ్యత ప్రమాణాలకు అనుగుణంగా ఉంటుంది.',
        'हमारे बीज मेडचल के दबीरपुर स्थित हमारी इकाई में प्रोसेस, ग्रेड और पैक किए जाते हैं, ताकि किसान तक पहुँचने वाला हर बैग हमारे गुणवत्ता मानकों पर खरा उतरे।',
      ),
      imageMedia: 'facility',
    },
  },
  {
    key: 'home.cta',
    type: 'cta',
    data: {
      title: t3('Looking for the right seed for your field?', 'మీ పొలానికి సరైన విత్తనం కోసం చూస్తున్నారా?', 'अपने खेत के लिए सही बीज ढूंढ रहे हैं?'),
      text: t3('Talk to us on WhatsApp or phone – we will help you choose the best variety for your season and soil.', 'వాట్సాప్ లేదా ఫోన్‌లో మాతో మాట్లాడండి – మీ సీజన్ మరియు నేలకు ఉత్తమ రకాన్ని ఎంచుకోవడంలో సహాయం చేస్తాము.', 'व्हाट्सऐप या फ़ोन पर हमसे बात करें – हम आपके मौसम और मिट्टी के लिए सबसे अच्छी किस्म चुनने में मदद करेंगे।'),
    },
  },
  {
    key: 'about.page',
    type: 'page',
    data: {
      title: t3('About Arka Seeds', 'ఆర్కా సీడ్స్ గురించి', 'अर्का सीड्स के बारे में'),
      intro: t3(
        'Arka Seeds is a seed company based in Medchal, Telangana, offering improved and hybrid paddy, hybrid maize, fodder jowar and sesamum seeds to farmers.',
        'ఆర్కా సీడ్స్ తెలంగాణలోని మేడ్చల్‌లో ఉన్న విత్తన సంస్థ. రైతులకు మెరుగైన మరియు హైబ్రిడ్ వరి, హైబ్రిడ్ మొక్కజొన్న, పశుగ్రాస జొన్న మరియు నువ్వుల విత్తనాలను అందిస్తుంది.',
        'अर्का सीड्स मेडचल, तेलंगाना स्थित एक बीज कंपनी है, जो किसानों को उन्नत और संकर धान, संकर मक्का, चारा ज्वार और तिल के बीज उपलब्ध कराती है।',
      ),
      sections: [
        {
          title: t3('What we do', 'మేము ఏమి చేస్తాము', 'हम क्या करते हैं'),
          text: t3(
            'We select high-yielding varieties suited to Kharif and Rabi, process and grade the seed at our own facility, and pack it in sealed bags so farmers get pure, healthy seed.',
            'ఖరీఫ్ మరియు రబీకి అనుకూలమైన అధిక దిగుబడి రకాలను ఎంచుకుంటాము, మా సొంత కేంద్రంలో విత్తనాన్ని ప్రాసెస్ చేసి గ్రేడ్ చేస్తాము, రైతులకు స్వచ్ఛమైన, ఆరోగ్యకరమైన విత్తనం అందేలా సీల్ చేసిన సంచుల్లో ప్యాక్ చేస్తాము.',
            'हम खरीफ और रबी के लिए उपयुक्त अधिक उपज वाली किस्में चुनते हैं, अपनी इकाई में बीज को प्रोसेस और ग्रेड करते हैं, और सीलबंद बैग में पैक करते हैं ताकि किसानों को शुद्ध, स्वस्थ बीज मिले।',
          ),
        },
        {
          title: t3('Our promise', 'మా వాగ్దానం', 'हमारा वादा'),
          text: t3(
            '“Agriculture will be shine” with Arka Seeds – quality seeds for a prosperous tomorrow.',
            'ఆర్కా సీడ్స్‌తో “వ్యవసాయం వెలుగొందుతుంది” – సమృద్ధిగల రేపటి కోసం నాణ్యమైన విత్తనాలు.',
            'अर्का सीड्स के साथ “कृषि चमकेगी” – समृद्ध कल के लिए गुणवत्तापूर्ण बीज।',
          ),
        },
      ],
      imageMedia: 'facility',
    },
  },
  {
    key: 'footer',
    type: 'footer',
    data: {
      text: t3(
        'Improved paddy, hybrid paddy, hybrid maize, fodder jowar and sesamum seeds from Medchal, Telangana.',
        'మేడ్చల్, తెలంగాణ నుండి మెరుగైన వరి, హైబ్రిడ్ వరి, హైబ్రిడ్ మొక్కజొన్న, పశుగ్రాస జొన్న మరియు నువ్వుల విత్తనాలు.',
        'मेडचल, तेलंगाना से उन्नत धान, संकर धान, संकर मक्का, चारा ज्वार और तिल के बीज।',
      ),
    },
  },
];
