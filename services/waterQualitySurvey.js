/**
 * Pure Domain Logic & Calculations for NWBDCP Water Quality Survey (पाणी गुणवत्ता सर्वेक्षण - WQS)
 * Completely isolated from NVBDCP and existing NWBDCP BIO/CHEM/BP functions.
 * Consumes existing Anujiv Tapasani water sources (NWBDCP_WaterSources) & village master read-only.
 */

export const WQS_PHC_DEFAULT = 'प्रा. आ. केंद्र भादा';
export const WQS_TALUKA_DEFAULT = 'औसा';

export const WQS_QUESTIONS = {
  A: [
    { q: 'स्रोताभोवतालचा परिसर अस्वच्छ, १५ मीटर अंतरापर्यंत सांडपाणी साचून राहते का?', marks: 15 },
    { q: 'स्रोताच्या सर्वात जवळील शौचालय/गाईगुरांचा गोठा स्रोतापासून १५ मीटर अंतरात उंचावर आहे का?', marks: 5 },
    { q: 'टाकीतून गावाला पाणी पुरवठा करणाऱ्या पाईप लाईनला व्हॉल्व/गळती आहे का?', marks: 20 },
    { q: 'पाण्याची साठवण टाकीस गळती आहे काय? तोटी विना नळ आहेत का?', marks: 5 },
    { q: 'टाकी तीन महिन्यातून एकदा स्वच्छ करुन टाकीवरती ऑइल पेंटने तारीख लिहली नाही काय?', marks: 5 },
    { q: 'स्रोतापासून ते टाकी पर्यंतची पाईपलाईन गटारीखालून गेली आहे काय?', marks: 5 },
    { q: 'टाकीतून गावाला पाणीपुरवठा करणारा पाईप लाईन गटाराजवळून अथवा गटारातून गेली आहे काय?', marks: 10 },
    { q: 'ग्रामपंचायतीकडील टि.सी.एल. साठा नोंदवही व ओ.टी.टेस्ट च्या नोंदी अनियमित घेतल्या जात नाही काय?', marks: 5 },
    { q: 'मागील तीन महिन्यातील पाणी नमुना पिण्यास अयोग्य आहे काय? / नमुना घेतला नाही काय?', marks: 5 },
    { q: 'मागील टी.सी.एल. नमुन्यामधील क्लोरिनचे प्रमाण २० टक्के पेक्षा कमी / नमुना घेतला नाही काय?', marks: 5 },
    { q: 'ग्रामपंचायतीची मागील ६ महिन्याची टी.सी.एल. गरज व वापर यामध्ये तफावत आहे काय? (२०% तफावत ग्राह्य धरावी)', marks: 20 }
  ],
  B: [
    { q: 'स्रोताभोवतालचा परिसर अस्वच्छ, १५ मीटर अंतरापर्यंत सांडपाणी साचून राहते का?', marks: 15 },
    { q: 'स्रोताच्या सर्वात जवळील शौचालय/गाईगुरांचा गोठा स्रोतापासून १५ मीटर अंतरात उंचावर आहे का?', marks: 5 },
    { q: 'स्रोतापासून १५ मीटर अंतरापर्यंत सांडपाणी साचून राहते का?', marks: 10 },
    { q: 'स्रोताभोवतालची सिमेंटची फरशी १ मीटर पेक्षा कमी रुंदीची आहे का?', marks: 5 },
    { q: 'कुपनलिका/हातपंप/ट्युबवेल सहा महिन्यातून एकदा नमुना दुषित आले नंतर शुद्धीकरण केले जात नाही काय?', marks: 10 },
    { q: 'कुपनलिका/हातपंप/ट्युबवेल च्या पानाची जोडणी सैल होऊन फरशीतून (प्लॅटफॉर्म) पाणी आत जात आहे काय?', marks: 20 },
    { q: 'मागील तीन महिन्यातील पाणी नमुना पिण्यास अयोग्य आहे काय? / नमुना घेतला नाही काय?', marks: 5 },
    { q: 'ग्रामपंचायतीकडील टी.सी.एल. साठा नोंदवही व ओ.टी.टेस्ट च्या नोंदी अनियमित घेतल्या जातात काय?', marks: 5 },
    { q: 'मागील टी.सी.एल. नमुन्यामधील क्लोरिनचे प्रमाण २० टक्के पेक्षा कमी / नमुना घेतला नाही काय?', marks: 5 },
    { q: 'ग्रामपंचायतीची मागील ६ महिन्याची टी.सी.एल. गरज व वापर यामध्ये तफावत आहे काय? (२०% तफावत ग्राह्य धरावी)', marks: 20 }
  ],
  C: [
    { q: 'स्रोताभोवतालचा परिसर अस्वच्छ, १५ मीटर अंतरापर्यंत सांडपाणी साचून राहते का?', marks: 15 },
    { q: 'स्रोताच्या सर्वात जवळील शौचालय/गाईगुरांचा गोठा स्रोतापासून १५ मीटर अंतरात उंचावर आहे का?', marks: 5 },
    { q: 'स्रोतापासून १५ मीटर अंतरापर्यंत सांडपाणी साचून राहते का?', marks: 20 },
    { q: 'विहिरीवर झाकण/जाळी नाही काय?', marks: 5 },
    { q: 'विहिरीच्या भिंती १ मीटर वरपर्यंत संरक्षक भिंती व्यवस्थित बांधून रहाट बसविण्यात आले नाहीत काय?', marks: 10 },
    { q: 'विहिरीत कपडे, जनावरे, वाहने, धुणे, अंघोळ करणे, इत्यादी प्रकार केले जातात काय?', marks: 10 },
    { q: 'मागील तीन महिन्यातील पाणी नमुना पिण्यास अयोग्य आहे काय? / नमुना घेतला नाही काय?', marks: 5 },
    { q: 'मागील टी.सी.एल. नमुन्यामधील क्लोरिनचे प्रमाण २० टक्के पेक्षा कमी / नमुना घेतला नाही काय?', marks: 5 },
    { q: 'ग्रामपंचायतीकडील टी.सी.एल. साठा नोंदवही व ओ.टी.टेस्ट च्या नोंदी अनियमित घेतल्या जातात काय?', marks: 5 },
    { q: 'ग्रामपंचायतीची मागील ६ महिन्याची टी.सी.एल. गरज व वापर यामध्ये तफावत आहे काय? (२०% तफावत ग्राह्य धरावी)', marks: 20 }
  ]
};

const MARATHI_DIGITS = ['०', '१', '२', '३', '४', '५', '६', '७', '८', '९'];

export function toDevanagariNumber(num) {
  return String(num == null ? '' : num).replace(/[0-9]/g, d => MARATHI_DIGITS[Number(d)] || d);
}

export function normalizeText(val) {
  return String(val == null ? '' : val).trim();
}

export function mapSourceTypeToFormType(sourceType) {
  const s = normalizeText(sourceType).toLowerCase();
  if (!s) return 'C';
  if (
    s.includes('नळ') ||
    s.includes('पाईप') ||
    s.includes('स्टॅन्ड पोस्ट') ||
    s.includes('stand post') ||
    s.includes('ro') ||
    s.includes('tap') ||
    s.includes('piped')
  ) {
    return 'A';
  }
  if (
    s.includes('हातपंप') ||
    s.includes('विद्युत पंप') ||
    s.includes('विद्युतपंप') ||
    s.includes('विद्युत बोअर') ||
    s.includes('बोअर') ||
    s.includes('handpump') ||
    s.includes('hand pump') ||
    s.includes('bore') ||
    s.includes('tube')
  ) {
    return 'B';
  }
  return 'C';
}

export function generateWqsPeriods(baseOrDate = 2026, maybeRefDate = new Date()) {
  const refDate = baseOrDate instanceof Date ? baseOrDate : (maybeRefDate instanceof Date ? maybeRefDate : new Date());
  const currentYear = refDate.getFullYear();
  const currentMonth = refDate.getMonth() + 1;

  // Floor at Oct 2026 so older kalavadis (2024, 2025, Apr 2026) stay restricted from new data entry.
  const unlocked = ['ऑक्टोबर २०२६'];
  const maxCheckYear = Math.max(2027, currentYear + (currentMonth >= 11 ? 1 : 0));

  for (let y = 2027; y <= maxCheckYear; y++) {
    const mYear = toDevanagariNumber(y);
    // April Y becomes available as upcoming starting Nov (Y-1), and stays valid through year Y
    if (currentYear > y || currentYear === y || (currentYear === y - 1 && currentMonth >= 11)) {
      unlocked.push(`एप्रिल ${mYear}`);
    }
    // October Y unlocks when October of year Y arrives (month >= 10)
    if (currentYear > y || (currentYear === y && currentMonth >= 10)) {
      unlocked.push(`ऑक्टोबर ${mYear}`);
    }
  }

  // Keep only last and current/upcoming kalavadi for new survey entry
  return unlocked.slice(-2);
}

export function generateWqsReportPeriods(baseYear = 2024, refDate = new Date()) {
  const d = refDate instanceof Date ? refDate : new Date();
  const currentYear = d.getFullYear();
  const currentMonth = d.getMonth() + 1;
  const startYear = Math.min(2024, Number(baseYear) || 2024);
  const maxCheckYear = Math.max(2027, currentYear + (currentMonth >= 11 ? 1 : 0));
  const periods = [];

  for (let y = startYear; y <= maxCheckYear; y++) {
    const mYear = toDevanagariNumber(y);
    if (y < currentYear || currentYear === y || (currentYear === y - 1 && currentMonth >= 11)) {
      periods.push(`एप्रिल ${mYear}`);
    }
    if (y < currentYear || (currentYear === y && currentMonth >= 10)) {
      periods.push(`ऑक्टोबर ${mYear}`);
    }
  }
  return periods;
}

export function getWqsEndDate(periodStr) {
  const p = normalizeText(periodStr);
  if (!p) return '';
  if (p.includes('एप्रिल')) return `३० ${p}`;
  if (p.includes('ऑक्टोबर')) return `३१ ${p}`;
  return p;
}

export function calculateWqsRisk(score) {
  const n = Number(score);
  if (!Number.isFinite(n) || n < 0) {
    return { code: 'LOW', marathi: 'सौम्य जोखीम', fullLabel: 'सौम्य जोखीम (Low Risk)', bg: '#d4edda', color: '#155724' };
  }
  if (n >= 70) {
    return { code: 'HIGH', marathi: 'तीव्र जोखीम', fullLabel: 'तीव्र जोखीम (High Risk)', bg: '#f8d7da', color: '#721c24' };
  }
  if (n >= 30) {
    return { code: 'MEDIUM', marathi: 'मध्यम जोखीम', fullLabel: 'मध्यम जोखीम (Medium Risk)', bg: '#fff3cd', color: '#856404' };
  }
  return { code: 'LOW', marathi: 'सौम्य जोखीम', fullLabel: 'सौम्य जोखीम (Low Risk)', bg: '#d4edda', color: '#155724' };
}

export function buildVillageLookup(villagesMaster = []) {
  const byName = new Map();
  (Array.isArray(villagesMaster) ? villagesMaster : []).forEach(v => {
    const name = normalizeText(v && (v.villageName || v.name));
    if (!name) return;
    byName.set(name, {
      village: name,
      subcenter: normalizeText(v.subcenter || v.upkendra),
      gramPanchayat: normalizeText(v.gramPanchayat) || name,
      population: Number(v.population) || 0
    });
  });
  return byName;
}

export function isWqsActiveSource(source) {
  if (!source || typeof source !== 'object') return false;
  const s = normalizeText(source.status).toLowerCase();
  return !s || s === 'active' || s === 'सक्रिय';
}

export function enrichAnujivSourcesForWqs(waterSources = [], villagesMaster = []) {
  const vilMap = buildVillageLookup(villagesMaster);
  return (Array.isArray(waterSources) ? waterSources : [])
    .filter(isWqsActiveSource)
    .map(src => {
      const village = normalizeText(src.village);
      const vMeta = vilMap.get(village);
      const subcenter = normalizeText(src.subcenter) || (vMeta && vMeta.subcenter) || '';
      const gramPanchayat = normalizeText(src.gramPanchayat) || (vMeta && vMeta.gramPanchayat) || village;
      const sourceType = normalizeText(src.sourceType);
      const formType = src.formType && ['A', 'B', 'C'].includes(String(src.formType).trim().toUpperCase())
        ? String(src.formType).trim().toUpperCase()
        : mapSourceTypeToFormType(sourceType);
      const sourceName = normalizeText(src.sourceName);
      const sourceCode = normalizeText(src.sourceCode || src.sourceId || src.id);
      return {
        id: normalizeText(src.id || sourceCode || `${subcenter}_${village}_${sourceName}`),
        sourceId: sourceCode,
        sourceCode,
        subcenter,
        gramPanchayat,
        village,
        sourceType,
        sourceName,
        location: normalizeText(src.location),
        formType,
        villagePopulation: vMeta ? vMeta.population : 0
      };
    })
    .filter(s => s.subcenter && s.village && s.sourceName);
}

export function buildWqsSurveyUniqueKey(period, village, formType, sourceName) {
  return `${normalizeText(period)}|${normalizeText(village)}|${normalizeText(formType).toUpperCase()}|${normalizeText(sourceName)}`;
}

export function buildWqsSurveyedSet(surveys = []) {
  const set = new Set();
  (Array.isArray(surveys) ? surveys : []).forEach(s => {
    if (!s) return;
    const key = buildWqsSurveyUniqueKey(s.surveyPeriod, s.village, s.formType, s.sourceName);
    if (normalizeText(s.surveyPeriod) && normalizeText(s.village) && normalizeText(s.formType) && normalizeText(s.sourceName)) {
      set.add(key);
    }
  });
  return set;
}

export function filterRemainingSourcesForSurvey({ sources = [], surveys = [], period = '', subcenter = '', village = '', formType = '' }) {
  const surveyedSet = buildWqsSurveyedSet(surveys);
  const targetVil = normalizeText(village);
  const targetSc = normalizeText(subcenter);
  const targetForm = normalizeText(formType).toUpperCase();
  const targetPeriod = normalizeText(period);

  const seen = new Set();
  return sources.filter(s => {
    if (targetSc && normalizeText(s.subcenter) !== targetSc) return false;
    if (targetVil && normalizeText(s.village) !== targetVil) return false;
    if (targetForm && normalizeText(s.formType).toUpperCase() !== targetForm) return false;
    const key = buildWqsSurveyUniqueKey(targetPeriod, s.village, s.formType, s.sourceName);
    if (targetPeriod && surveyedSet.has(key)) return false;
    const dedup = `${s.formType}|${s.sourceName}`;
    if (seen.has(dedup)) return false;
    seen.add(dedup);
    return true;
  });
}

export function validateAndCreateWqsSurvey(payload = {}, refDate = new Date()) {
  const surveyPeriod = normalizeText(payload.surveyPeriod);
  const formType = normalizeText(payload.formType).toUpperCase();
  const phc = normalizeText(payload.phc) || WQS_PHC_DEFAULT;
  const subcenter = normalizeText(payload.subcenter);
  const gramPanchayat = normalizeText(payload.gramPanchayat) || normalizeText(payload.village);
  const village = normalizeText(payload.village);
  const sourceId = normalizeText(payload.sourceId);
  const sourceCode = normalizeText(payload.sourceCode || payload.sourceId);
  const sourceName = normalizeText(payload.sourceName);
  const sourceType = normalizeText(payload.sourceType);
  const villagePopulation = Number(payload.villagePopulation);
  const dependentHouses = Number(payload.dependentHouses);
  const dependentPopulation = Number(payload.dependentPopulation);

  if (!surveyPeriod) return { ok: false, error: 'कृपया सर्वेक्षण कालावधी निवडा.' };
  const allowedPeriods = generateWqsPeriods(2026, refDate instanceof Date ? refDate : new Date());
  if (!allowedPeriods.includes(surveyPeriod)) {
    return {
      ok: false,
      error: `जुना किंवा अवैध सर्वेक्षण कालावधी प्रतिबंधित आहे. फक्त चालू / आगामी कालावधीसाठी (${allowedPeriods.join(' / ')}) नोंद करता येईल.`
    };
  }
  if (!['A', 'B', 'C'].includes(formType)) return { ok: false, error: 'कृपया वैध प्रपत्र (A/B/C) निवडा.' };
  if (!subcenter) return { ok: false, error: 'कृपया उपकेंद्र निवडा.' };
  if (!village) return { ok: false, error: 'कृपया गाव निवडा.' };
  if (!sourceName) return { ok: false, error: 'कृपया स्त्रोताचे नाव निवडा.' };

  if (!Number.isFinite(villagePopulation) || villagePopulation <= 0) {
    return { ok: false, error: 'गावाची एकूण लोकसंख्या शून्यापेक्षा जास्त असणे आवश्यक आहे.' };
  }
  if (!Number.isFinite(dependentHouses) || dependentHouses < 0) {
    return { ok: false, error: 'स्त्रोतावर अवलंबून असणारी कुटुंबे वैध संख्या भरा.' };
  }
  if (!Number.isFinite(dependentPopulation) || dependentPopulation <= 0) {
    return { ok: false, error: 'स्त्रोतावर अवलंबून असणारी लोकसंख्या शून्यापेक्षा जास्त असणे आवश्यक आहे.' };
  }
  if (dependentPopulation > villagePopulation) {
    return { ok: false, error: 'स्त्रोतावर अवलंबून असणारी लोकसंख्या गावाच्या एकूण लोकसंख्येपेक्षा जास्त असू शकत नाही!' };
  }

  const questions = WQS_QUESTIONS[formType];
  const rawScores = Array.isArray(payload.questionScores) ? payload.questionScores : [];
  if (rawScores.length !== questions.length) {
    return { ok: false, error: `प्रपत्र ${formType} साठी सर्व ${questions.length} प्रश्नांची उत्तरे निवडणे आवश्यक आहे.` };
  }

  const questionScores = rawScores.map((val, idx) => {
    const n = Number(val);
    const maxMarks = questions[idx].marks;
    if (!Number.isFinite(n) || (n !== 0 && n !== maxMarks)) {
      return null;
    }
    return n;
  });

  if (questionScores.some(v => v === null)) {
    return { ok: false, error: 'प्रश्नांचे गुण अवैध आहेत (फक्त होय किंवा नाही मूल्य निवडा).' };
  }

  const totalScore = questionScores.reduce((acc, n) => acc + n, 0);
  const risk = calculateWqsRisk(totalScore);
  const nowIso = new Date().toISOString();
  const id = normalizeText(payload.id) || `WQS_${Date.now()}_${Math.floor(1000 + Math.random() * 9000)}`;

  return {
    ok: true,
    survey: {
      id,
      surveyPeriod,
      formType,
      phc,
      subcenter,
      gramPanchayat,
      village,
      sourceId,
      sourceCode,
      sourceName,
      sourceType,
      villagePopulation,
      dependentHouses,
      dependentPopulation,
      totalScore,
      riskLevel: risk.marathi,
      questionScores,
      createdBy: normalizeText(payload.createdBy) || 'Web User',
      createdAt: payload.createdAt || nowIso,
      updatedAt: nowIso
    }
  };
}

function compareMarathiStrings(a, b) {
  return normalizeText(a).localeCompare(normalizeText(b), 'mr');
}

export function buildPendingCertificateData({ sources = [], surveys = [], period = '', subcenter = '' }) {
  const targetPeriod = normalizeText(period);
  const targetSc = normalizeText(subcenter);
  const surveyedSet = buildWqsSurveyedSet(surveys);

  const pending = sources
    .filter(s => (!targetSc || normalizeText(s.subcenter) === targetSc))
    .filter(s => {
      const key = buildWqsSurveyUniqueKey(targetPeriod, s.village, s.formType, s.sourceName);
      return !surveyedSet.has(key);
    })
    .sort((a, b) => compareMarathiStrings(a.gramPanchayat, b.gramPanchayat) || compareMarathiStrings(a.village, b.village) || compareMarathiStrings(a.sourceName, b.sourceName));

  const counts = { total: pending.length, A: 0, B: 0, C: 0 };
  pending.forEach(item => {
    const f = normalizeText(item.formType).toUpperCase();
    if (f === 'A') counts.A++;
    else if (f === 'B') counts.B++;
    else if (f === 'C') counts.C++;
  });

  return {
    period: targetPeriod,
    subcenter: targetSc,
    endDate: getWqsEndDate(targetPeriod),
    counts,
    pendingSources: pending
  };
}

export function buildSourceListData({ sources = [], subcenter = '' }) {
  const targetSc = normalizeText(subcenter);
  const filtered = sources
    .filter(s => !targetSc || normalizeText(s.subcenter) === targetSc)
    .slice()
    .sort((a, b) => compareMarathiStrings(a.gramPanchayat, b.gramPanchayat) || compareMarathiStrings(a.village, b.village) || compareMarathiStrings(a.sourceName, b.sourceName));

  const counts = { total: filtered.length, A: 0, B: 0, C: 0 };
  filtered.forEach(item => {
    const f = normalizeText(item.formType).toUpperCase();
    if (f === 'A') counts.A++;
    else if (f === 'B') counts.B++;
    else if (f === 'C') counts.C++;
  });

  return { subcenter: targetSc, counts, sources: filtered };
}

export function determineVillageCardColor({ popGreen = 0, popYellow = 0, popRed = 0, totalPop = 0 }) {
  if (!totalPop || totalPop <= 0) return 'Green';
  const pGreen = (popGreen / totalPop) * 100;
  const pYellow = (popYellow / totalPop) * 100;
  const pRed = (popRed / totalPop) * 100;
  if (pGreen >= 70) return 'Green';
  if (pYellow >= 70) return 'Yellow';
  if (pRed >= 70) return 'Red';
  const maxP = Math.max(pGreen, pYellow, pRed);
  if (maxP === pRed) return 'Red';
  if (maxP === pYellow) return 'Yellow';
  return 'Green';
}

export function buildVillageQualityCardData({ sources = [], surveys = [], period = '', subcenter = '', village = '' }) {
  const targetPeriod = normalizeText(period);
  const targetSc = normalizeText(subcenter);
  const targetVil = normalizeText(village);

  const sourceMap = new Map();
  sources.forEach(s => {
    sourceMap.set(`${normalizeText(s.village)}|${normalizeText(s.formType).toUpperCase()}|${normalizeText(s.sourceName)}`, s);
    sourceMap.set(`${normalizeText(s.village)}|${normalizeText(s.sourceName)}`, s);
  });

  let popGreen = 0;
  let popYellow = 0;
  let popRed = 0;
  let totalPop = 0;
  const villageSources = [];

  (Array.isArray(surveys) ? surveys : []).forEach(row => {
    if (normalizeText(row.surveyPeriod) !== targetPeriod) return;
    if (normalizeText(row.village) !== targetVil) return;
    if (targetSc && row.subcenter && normalizeText(row.subcenter) !== targetSc) return;

    const dPop = Number(row.dependentPopulation) || 0;
    const risk = normalizeText(row.riskLevel);
    const meta =
      sourceMap.get(`${targetVil}|${normalizeText(row.formType).toUpperCase()}|${normalizeText(row.sourceName)}`) ||
      sourceMap.get(`${targetVil}|${normalizeText(row.sourceName)}`);

    villageSources.push({
      source: normalizeText(row.sourceName),
      type: normalizeText(row.sourceType) || (meta && meta.sourceType) || '',
      formType: normalizeText(row.formType),
      pop: dPop,
      score: Number(row.totalScore) || 0,
      risk
    });

    totalPop += dPop;
    if (risk.includes('सौम्य')) popGreen += dPop;
    else if (risk.includes('मध्यम')) popYellow += dPop;
    else if (risk.includes('तीव्र')) popRed += dPop;
  });

  if (villageSources.length === 0) {
    return null;
  }

  const cardColor = determineVillageCardColor({ popGreen, popYellow, popRed, totalPop });
  const gpMatch = sources.find(s => normalizeText(s.village) === targetVil);
  const gramPanchayat = (gpMatch && gpMatch.gramPanchayat) || normalizeText(surveys.find(s => normalizeText(s.village) === targetVil)?.gramPanchayat) || targetVil;
  const cardNameMarathi = cardColor === 'Green' ? 'हिरवे कार्ड' : (cardColor === 'Yellow' ? 'पिवळे कार्ड' : 'लाल कार्ड');

  return {
    period: targetPeriod,
    endDate: getWqsEndDate(targetPeriod),
    subcenter: targetSc,
    village: targetVil,
    gramPanchayat,
    cardColor,
    cardNameMarathi,
    popGreen,
    popYellow,
    popRed,
    totalPop,
    villageSources
  };
}

export function buildFinalExcelSheetsData({ sources = [], surveys = [], period = '' }) {
  const targetPeriod = normalizeText(period);
  const masterMap = new Map();
  sources.forEach(s => {
    const key = `${normalizeText(s.village)}|${normalizeText(s.formType).toUpperCase()}|${normalizeText(s.sourceName)}`;
    masterMap.set(key, s);
  });

  const commonHeaderStart = [
    'अ.क्र', 'तालुका', 'प्रा.आ.केंद्र', 'उपकेंद्र', 'ग्रामपंचायत', 'गाव',
    'लोकसंख्या', 'जनगनना कोड', 'स्त्रोत (प्रकार)', 'स्त्रोत स्थळ वर्णन',
    'स्त्रोताचा संकेतांक', 'अवलंबुन कुटूंब', 'अवलंबुन लोकसंख्या'
  ];
  const commonHeaderEnd = ['एकुण गुण', 'जोखीम स्तर'];

  const rowsA = [[`पिण्याचे पाणी योजना स्वच्छता सर्वेक्षण माहिती प्रपत्र - अ (${targetPeriod})`], [...commonHeaderStart, ...WQS_QUESTIONS.A.map(x => x.q), ...commonHeaderEnd]];
  const rowsB = [[`पिण्याचे पाणी योजना स्वच्छता सर्वेक्षण माहिती प्रपत्र - ब (${targetPeriod})`], [...commonHeaderStart, ...WQS_QUESTIONS.B.map(x => x.q), ...commonHeaderEnd]];
  const rowsC = [[`पिण्याचे पाणी योजना स्वच्छता सर्वेक्षण माहिती प्रपत्र - क (${targetPeriod})`], [...commonHeaderStart, ...WQS_QUESTIONS.C.map(x => x.q), ...commonHeaderEnd]];

  const summaryMap = new Map();
  let phcName = '';

  (Array.isArray(surveys) ? surveys : []).forEach(s => {
    if (normalizeText(s.surveyPeriod) !== targetPeriod) return;
    const fType = normalizeText(s.formType).toUpperCase();
    const phc = normalizeText(s.phc) || WQS_PHC_DEFAULT;
    if (!phcName) phcName = phc;

    const subc = normalizeText(s.subcenter);
    const vil = normalizeText(s.village);
    const src = normalizeText(s.sourceName);
    const meta = masterMap.get(`${vil}|${fType}|${src}`);
    const gp = normalizeText(s.gramPanchayat) || (meta && meta.gramPanchayat) || vil;
    const sId = normalizeText(s.sourceCode || s.sourceId) || (meta && meta.sourceCode) || '';
    const sType = normalizeText(s.sourceType) || (meta && meta.sourceType) || '';
    const dPop = Number(s.dependentPopulation) || 0;
    const scores = Array.isArray(s.questionScores) ? s.questionScores : [];

    const commonData = [WQS_TALUKA_DEFAULT, phc, subc, gp, vil, s.villagePopulation || 0, '', sType, src, sId, s.dependentHouses || 0, dPop];

    if (fType === 'A') {
      const qVals = Array.from({ length: 11 }, (_, idx) => scores[idx] ?? '');
      rowsA.push([0, ...commonData, ...qVals, s.totalScore, s.riskLevel]);
    } else if (fType === 'B') {
      const qVals = Array.from({ length: 10 }, (_, idx) => scores[idx] ?? '');
      rowsB.push([0, ...commonData, ...qVals, s.totalScore, s.riskLevel]);
    } else if (fType === 'C') {
      const qVals = Array.from({ length: 10 }, (_, idx) => scores[idx] ?? '');
      rowsC.push([0, ...commonData, ...qVals, s.totalScore, s.riskLevel]);
    }

    const sumKey = `${subc}|${gp}|${vil}`;
    if (!summaryMap.has(sumKey)) {
      summaryMap.set(sumKey, { subc, gp, vil, popGreen: 0, popYellow: 0, popRed: 0, totalPop: 0 });
    }
    const bucket = summaryMap.get(sumKey);
    bucket.totalPop += dPop;
    const risk = normalizeText(s.riskLevel);
    if (risk.includes('सौम्य')) bucket.popGreen += dPop;
    else if (risk.includes('मध्यम')) bucket.popYellow += dPop;
    else if (risk.includes('तीव्र')) bucket.popRed += dPop;
  });

  const sortFormRows = (rows) => {
    const hdr = rows.slice(0, 2);
    const data = rows.slice(2).sort((a, b) => compareMarathiStrings(a[4], b[4]) || compareMarathiStrings(a[5], b[5]) || compareMarathiStrings(a[9], b[9]));
    data.forEach((r, idx) => { r[0] = idx + 1; });
    return [...hdr, ...data];
  };

  const summaryArray = Array.from(summaryMap.values())
    .sort((a, b) => compareMarathiStrings(a.gp, b.gp) || compareMarathiStrings(a.vil, b.vil));

  const rowsSummary = [
    [`पाणी गुणवत्ता सर्वेक्षण - ${targetPeriod}`, '', '', '', '', '', ''],
    [`प्राथमिक आरोग्य केंद्र: ${phcName || WQS_PHC_DEFAULT}`, '', '', '', '', '', ''],
    ['अ.क्र.', 'उपकेंद्र', 'ग्रामपंचायत', 'गाव', 'दिलेले कार्ड', '', ''],
    ['', '', '', '', 'हिरवे', 'पिवळे', 'लाल']
  ];

  summaryArray.forEach((s, idx) => {
    const color = s.totalPop > 0 ? determineVillageCardColor(s) : null;
    rowsSummary.push([
      idx + 1,
      s.subc,
      s.gp,
      s.vil,
      color === 'Green' ? '✔' : '--',
      color === 'Yellow' ? '✔' : '--',
      color === 'Red' ? '✔' : '--'
    ]);
  });

  return {
    rowsA: sortFormRows(rowsA),
    rowsB: sortFormRows(rowsB),
    rowsC: sortFormRows(rowsC),
    rowsSummary
  };
}
