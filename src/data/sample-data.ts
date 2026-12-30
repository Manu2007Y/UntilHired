import { CATEGORIES } from "@/data/categories";
import type {
  AttemptRecord,
  LeaderboardEntry,
  Question,
  SampleUser,
  Subcategory,
} from "@/types";

export const SAMPLE_YEARS = [2026, 2025] as const;

export const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
] as const;

export const SAMPLE_USERS: SampleUser[] = [
  {
    id: "u-kalyan",
    username: "kalyan_kumar",
    displayName: "Kalyan Kumar",
    role: "user",
  },
  {
    id: "u-admin",
    username: "admin_manohar",
    displayName: "Manohar (Admin)",
    role: "admin",
  },
  {
    id: "u-sneha",
    username: "sneha_p",
    displayName: "Sneha P.",
    role: "user",
  },
  {
    id: "u-ravi",
    username: "ravi_k",
    displayName: "Ravi K.",
    role: "user",
  },
];

export function buildSubcategoriesForYear(year: number): Subcategory[] {
  const list: Subcategory[] = [];
  for (const cat of CATEGORIES) {
    MONTH_NAMES.forEach((monthName, idx) => {
      const m = idx + 1;
      list.push({
        id: `${cat.id}-${year}-${String(m).padStart(2, "0")}`,
        categoryId: cat.id,
        year,
        month: m,
        name: monthName,
        order: m,
      });
    });
  }
  return list;
}

export const SAMPLE_SUBCATEGORIES: Subcategory[] = [
  ...buildSubcategoriesForYear(2026),
  ...buildSubcategoriesForYear(2025),
];

export const SAMPLE_QUESTIONS: Question[] = [
  // Telangana Special - Jan 2026 (English)
  {
    id: "q-ts-2026-01-en-1",
    subcategoryId: "telangana-special-2026-01",
    categoryId: "telangana-special",
    year: 2026,
    language: "en",
    text: "What is the primary objective of the 'Gruha Jyothi' scheme announced by the Telangana Government?",
    options: {
      A: "Free electricity up to 200 units per month for eligible households",
      B: "Free bus travel for women across Telangana",
      C: "Crop loan waiver up to Rs. 2 lakh for farmers",
      D: "Monthly pension hike for senior citizens",
    },
    answer: "A",
    explanation:
      "Under the Gruha Jyothi guarantee, eligible domestic households in Telangana receive zero electricity bills for consumption up to 200 units per month.",
    sourceLine:
      "Gruha Jyothi provides free electricity up to 200 units for eligible families.",
  },
  {
    id: "q-ts-2026-01-en-2",
    subcategoryId: "telangana-special-2026-01",
    categoryId: "telangana-special",
    year: 2026,
    language: "en",
    text: "Consider the following statements regarding the Telangana 'Indiramma Indlu' housing scheme:\n1. Priority is given to homeless poor families who own a house site.\n2. Financial assistance of Rs. 5 lakh is provided for house construction.\n\nWhich of the statements given above is/are correct?",
    options: {
      A: "1 only",
      B: "2 only",
      C: "Both 1 and 2",
      D: "Neither 1 nor 2",
    },
    answer: "C",
    explanation:
      "Both statements are correct. Indiramma Indlu provides Rs. 5 lakh financial assistance for construction of houses, prioritizing landless/homeless eligible families with a plot.",
    sourceLine:
      "Indiramma Indlu offers Rs. 5 lakh support for eligible families with a plot.",
  },
  {
    id: "q-ts-2026-01-en-3",
    subcategoryId: "telangana-special-2026-01",
    categoryId: "telangana-special",
    year: 2026,
    language: "en",
    text: "Which city in Telangana hosted the BioAsia 2026 Life Sciences and Healthcare forum?",
    options: {
      A: "Warangal",
      B: "Hyderabad",
      C: "Nizamabad",
      D: "Karimnagar",
    },
    answer: "B",
    explanation:
      "Hyderabad hosts the annual BioAsia summit, bringing together global biotech, pharma, and healthcare leaders.",
  },
  {
    id: "q-ts-2026-01-en-4",
    subcategoryId: "telangana-special-2026-01",
    categoryId: "telangana-special",
    year: 2026,
    language: "en",
    text: "Match the following Telangana initiatives with their focus areas:\n1. Mahalakshmi — a) Free bus travel for women\n2. Cheyutha — b) Social security pensions\n3. Yuva Vikasam — c) Student & youth support\n\nSelect the correct match:",
    options: {
      A: "1-a, 2-b, 3-c",
      B: "1-b, 2-a, 3-c",
      C: "1-c, 2-b, 3-a",
      D: "1-a, 2-c, 3-b",
    },
    answer: "A",
    explanation:
      "Mahalakshmi covers free RTC bus travel for women, Cheyutha covers enhanced social security pensions, and Yuva Vikasam targets youth and student assistance.",
  },

  // Telangana Special - Jan 2026 (Telugu)
  {
    id: "q-ts-2026-01-te-1",
    subcategoryId: "telangana-special-2026-01",
    categoryId: "telangana-special",
    year: 2026,
    language: "te",
    text: "తెలంగాణ ప్రభుత్వం ప్రకటించిన 'గృహ జ్యోతి' పథకం ముఖ్య ఉద్దేశ్యం ఏమిటి?",
    options: {
      A: "అర్హులైన కుటుంబాలకు నెలకు 200 యూనిట్ల వరకు ఉచిత విద్యుత్",
      B: "మహిళలకు ఉచిత బస్సు ప్రయాణం",
      C: "రైతులకు రూ. 2 లక్షల వరకు రుణమాఫీ",
      D: "వృద్ధులకు పింఛన్ పెంపు",
    },
    answer: "A",
    explanation:
      "గృహ జ్యోతి పథకం కింద అర్హత గల ప్రతి కుటుంబానికి నెలకు 200 యూనిట్ల వరకు ఉచిత విద్యుత్ అందిస్తారు.",
    sourceLine:
      "గృహ జ్యోతి పథకం ద్వారా అర్హులైన కుటుంబాలకు 200 యూనిట్ల వరకు ఉచిత విద్యుత్.",
  },
  {
    id: "q-ts-2026-01-te-2",
    subcategoryId: "telangana-special-2026-01",
    categoryId: "telangana-special",
    year: 2026,
    language: "te",
    text: "తెలంగాణ 'ఇందిరమ్మ ఇండ్లు' పథకానికి సంబంధించి క్రింది ప్రకటనలను పరిశీలించండి:\n1. సొంత స్థలం ఉన్న నిరుపేద కుటుంబాలకు ప్రాధాన్యత ఇస్తారు.\n2. ఇంటి నిర్మాణానికి రూ. 5 లక్షల ఆర్థిక సహాయం అందిస్తారు.\n\nపైన పేర్కొన్న ప్రకటనలలో ఏది/ఏవి సరైనవి?",
    options: {
      A: "1 మాత్రమే",
      B: "2 మాత్రమే",
      C: "1 మరియు 2 రెండూ",
      D: "1 లేదా 2 కాదు",
    },
    answer: "C",
    explanation:
      "రెండు ప్రకటనలు సరైనవే. సొంత స్థలం ఉన్న అర్హులైన కుటుంబాలకు ఇంటి నిర్మాణం కోసం రూ. 5 లక్షల ఆర్థిక సహాయం అందజేస్తారు.",
    sourceLine:
      "ఇందిరమ్మ ఇండ్లు పథకం కింద ఇంటి నిర్మాణానికి రూ. 5 లక్షల సహాయం.",
  },
  {
    id: "q-ts-2026-01-te-3",
    subcategoryId: "telangana-special-2026-01",
    categoryId: "telangana-special",
    year: 2026,
    language: "te",
    text: "తెలంగాణలో బయోఏషియా (BioAsia 2026) లైఫ్ సైన్సెస్ సదస్సు ఏ నగరంలో జరిగింది?",
    options: {
      A: "వరంగల్",
      B: "హైదరాబాద్",
      C: "నిజామాబాద్",
      D: "కరీంనగర్",
    },
    answer: "B",
    explanation:
      "ప్రతి సంవత్సరం హైదరాబాద్‌లో బయోఏషియా అంతర్జాతీయ లైఫ్ సైన్సెస్ సదస్సు నిర్వహించబడుతుంది.",
  },

  // Summits, Meetings and Forums - Jan 2026 (English & Telugu)
  {
    id: "q-sm-2026-01-en-1",
    subcategoryId: "summits-meetings-forums-2026-01",
    categoryId: "summits-meetings-forums",
    year: 2026,
    language: "en",
    text: "Where was the World Economic Forum (WEF) Annual Meeting 2026 held?",
    options: {
      A: "Geneva, Switzerland",
      B: "Davos, Switzerland",
      C: "Paris, France",
      D: "Vienna, Austria",
    },
    answer: "B",
    explanation:
      "The World Economic Forum Annual Meeting takes place every January in Davos-Klosters, Switzerland.",
    sourceLine: "WEF 2026 Annual Meeting convened in Davos in January 2026.",
  },
  {
    id: "q-sm-2026-01-en-2",
    subcategoryId: "summits-meetings-forums-2026-01",
    categoryId: "summits-meetings-forums",
    year: 2026,
    language: "en",
    text: "Which Indian city hosted the 18th Pravasi Bharatiya Divas convention?",
    options: {
      A: "Bhubaneswar",
      B: "Indore",
      C: "Varanasi",
      D: "Bengaluru",
    },
    answer: "A",
    explanation:
      "Bhubaneswar, Odisha hosted the 18th Pravasi Bharatiya Divas convention celebrating the Indian diaspora.",
  },
  {
    id: "q-sm-2026-01-te-1",
    subcategoryId: "summits-meetings-forums-2026-01",
    categoryId: "summits-meetings-forums",
    year: 2026,
    language: "te",
    text: "ప్రపంచ ఆర్థిక వేదిక (WEF) వార్షిక సమావేశం 2026 ఎక్కడ జరిగింది?",
    options: {
      A: "జెనీవా, స్విట్జర్లాండ్",
      B: "దావోస్, స్విట్జర్లాండ్",
      C: "పారిస్, ఫ్రాన్స్",
      D: "వియన్నా, ఆస్ట్రియా",
    },
    answer: "B",
    explanation:
      "ప్రపంచ ఆర్థిక వేదిక వార్షిక సమావేశం ప్రతి జనవరిలో స్విట్జర్లాండ్‌లోని దావోస్‌లో జరుగుతుంది.",
  },

  // Schemes, Policies, Laws and Portals - Feb 2026 (English & Telugu)
  {
    id: "q-sp-2026-02-en-1",
    subcategoryId: "schemes-policies-laws-portals-2026-02",
    categoryId: "schemes-policies-laws-portals",
    year: 2026,
    language: "en",
    text: "The 'PM Surya Ghar: Muft Bijli Yojana' aims to provide free electricity to 1 crore households through which source?",
    options: {
      A: "Small hydro plants",
      B: "Rooftop solar panels",
      C: "Biogas plants",
      D: "Offshore wind turbines",
    },
    answer: "B",
    explanation:
      "PM Surya Ghar: Muft Bijli Yojana subsidizes rooftop solar installations to provide up to 300 units of free electricity per month.",
  },
  {
    id: "q-sp-2026-02-te-1",
    subcategoryId: "schemes-policies-laws-portals-2026-02",
    categoryId: "schemes-policies-laws-portals",
    year: 2026,
    language: "te",
    text: "'పీఎం సూర్య ఘర్: ముఫ్త్ బిజిలీ యోజన' పథకం కింద కోటి కుటుంబాలకు ఏ వనరు ద్వారా ఉచిత విద్యుత్ అందించాలని లక్ష్యంగా పెట్టుకున్నారు?",
    options: {
      A: "చిన్న జల విద్యుత్ కేంద్రాలు",
      B: "రూఫ్‌టాప్ సోలార్ ప్యానెల్లు",
      C: "బయోగ్యాస్ ప్లాంట్లు",
      D: "పవన విద్యుత్ కేంద్రాలు",
    },
    answer: "B",
    explanation:
      "ఇళ్ల పైకప్పులపై సోలార్ ప్యానెల్లు ఏర్పాటు చేసుకోవడానికి రాయితీ ఇచ్చి నెలకు 300 యూనిట్ల వరకు ఉచిత విద్యుత్ అందించడం ఈ పథకం ఉద్దేశ్యం.",
  },

  // Science, Space and Environment - Jan 2026 (English)
  {
    id: "q-ss-2026-01-en-1",
    subcategoryId: "science-space-environment-2026-01",
    categoryId: "science-space-environment",
    year: 2026,
    language: "en",
    text: "Which ISRO mission successfully demonstrated autonomous space docking (SpaDeX) in Earth orbit?",
    options: {
      A: "Aditya-L1",
      B: "SpaDeX (Space Docking Experiment)",
      C: "XPoSat",
      D: "EOS-08",
    },
    answer: "B",
    explanation:
      "ISRO's SpaDeX mission demonstrated precision rendezvous and docking of two small spacecraft (SDX01 and SDX02) in low-Earth orbit.",
  },

  // 2025 sample question so switching years works in Stage 1
  {
    id: "q-ts-2025-12-en-1",
    subcategoryId: "telangana-special-2025-12",
    categoryId: "telangana-special",
    year: 2025,
    language: "en",
    text: "Which Telangana district was recognized for pioneering rural digital literacy hubs in late 2025?",
    options: {
      A: "Siddipet",
      B: "Adilabad",
      C: "Khammam",
      D: "Mahabubnagar",
    },
    answer: "A",
    explanation:
      "Siddipet district expanded village-level digital literacy and e-governance centres in late 2025.",
  },
  {
    id: "q-ts-2025-12-te-1",
    subcategoryId: "telangana-special-2025-12",
    categoryId: "telangana-special",
    year: 2025,
    language: "te",
    text: "2025 చివరలో గ్రామీణ డిజిటల్ అక్షరాస్యత కేంద్రాల ఏర్పాటులో ఏ తెలంగాణ జిల్లా గుర్తింపు పొందింది?",
    options: {
      A: "సిద్దిపేట",
      B: "ఆదిలాబాద్",
      C: "ఖమ్మం",
      D: "మహబూబ్‌నగర్",
    },
    answer: "A",
    explanation:
      "2025 చివరలో సిద్దిపేట జిల్లా గ్రామ స్థాయి డిజిటల్ అక్షరాస్యత కేంద్రాలను విస్తరించింది.",
  },
];

// Initial sample attempts for the demo user so Home progress, Wrong Answers & Practice resume state feel alive
export const INITIAL_SAMPLE_ATTEMPTS: Record<string, AttemptRecord> = {
  "q-ts-2026-01-en-1": {
    questionId: "q-ts-2026-01-en-1",
    chosen: "A",
    isCorrect: true,
    timestamp: Date.now() - 86400_000,
  },
  "q-ts-2026-01-en-2": {
    questionId: "q-ts-2026-01-en-2",
    chosen: "B",
    isCorrect: false,
    timestamp: Date.now() - 3600_000,
  },
  "q-sm-2026-01-en-1": {
    questionId: "q-sm-2026-01-en-1",
    chosen: "D",
    isCorrect: false,
    timestamp: Date.now() - 1800_000,
  },
};

export const SAMPLE_LEADERBOARD: LeaderboardEntry[] = [
  {
    userId: "u-sneha",
    username: "sneha_p",
    displayName: "Sneha P.",
    solved: 345,
    accuracy: 89,
    streak: 12,
  },
  {
    userId: "u-ravi",
    username: "ravi_k",
    displayName: "Ravi K.",
    solved: 320,
    accuracy: 84,
    streak: 5,
  },
  {
    userId: "u-ajay",
    username: "ajay_g",
    displayName: "Ajay G.",
    solved: 298,
    accuracy: 81,
    streak: 8,
  },
  {
    userId: "u-pradeep",
    username: "pradeep_t",
    displayName: "Pradeep T.",
    solved: 285,
    accuracy: 79,
    streak: 6,
  },
  {
    userId: "u-kalyan",
    username: "kalyan_kumar",
    displayName: "Kalyan Kumar",
    solved: 242,
    accuracy: 82,
    streak: 7,
  },
  {
    userId: "u-madhavi",
    username: "madhavi_s",
    displayName: "Madhavi S.",
    solved: 215,
    accuracy: 78,
    streak: 3,
  },
  {
    userId: "u-suresh",
    username: "suresh_b",
    displayName: "Suresh B.",
    solved: 190,
    accuracy: 76,
    streak: 0,
  },
];
