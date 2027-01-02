import test from 'node:test';
import assert from 'node:assert/strict';

import {
  WQS_QUESTIONS,
  mapSourceTypeToFormType,
  generateWqsPeriods,
  getWqsEndDate,
  calculateWqsRisk,
  enrichAnujivSourcesForWqs,
  filterRemainingSourcesForSurvey,
  validateAndCreateWqsSurvey,
  determineVillageCardColor,
  buildPendingCertificateData,
  buildSourceListData,
  buildVillageQualityCardData,
  buildFinalExcelSheetsData
} from '../services/waterQualitySurvey.js';

await import('../static-helpers.js');
const H = globalThis.StaticClientHelpers;

test('WQS form questions sum to exactly 100 marks for A, B, and C', () => {
  assert.equal(WQS_QUESTIONS.A.length, 11);
  assert.equal(WQS_QUESTIONS.B.length, 10);
  assert.equal(WQS_QUESTIONS.C.length, 10);
  for (const formKey of ['A', 'B', 'C']) {
    const sum = WQS_QUESTIONS[formKey].reduce((acc, q) => acc + q.marks, 0);
    assert.equal(sum, 100, `Form ${formKey} marks must sum to 100`);
    assert.equal(
      H.WQS_QUESTIONS[formKey].reduce((acc, q) => acc + q.marks, 0),
      100,
      `StaticClientHelpers Form ${formKey} marks must sum to 100`
    );
  }
});

test('WQS sourceType -> Form A/B/C mapping parity (server + static)', () => {
  const cases = [
    ['सार्वजनिक पाणीपुरवठा योजना (नळ योजना)', 'A'],
    ['नळ योजना', 'A'],
    ['स्टॅन्ड पोस्ट', 'A'],
    ['RO Plant', 'A'],
    ['हातपंप', 'B'],
    ['विद्युत पंप', 'B'],
    ['विद्युत बोअरपंप', 'B'],
    ['बोअरवेल', 'B'],
    ['विहीर', 'C'],
    ['आड', 'C'],
    ['', 'C']
  ];
  for (const [srcType, expected] of cases) {
    assert.equal(mapSourceTypeToFormType(srcType), expected, `server map failed for ${srcType}`);
    assert.equal(H.mapSourceTypeToFormType(srcType), expected, `static map failed for ${srcType}`);
  }
});

test('WQS periods generation and end-date calculation', () => {
  assert.deepEqual(
    generateWqsPeriods(2024, new Date(2026, 3, 15)), // April 2026
    ['एप्रिल २०२४', 'ऑक्टोबर २०२४', 'एप्रिल २०२५', 'ऑक्टोबर २०२५', 'एप्रिल २०२६']
  );
  assert.deepEqual(
    generateWqsPeriods(2024, new Date(2026, 8, 1)), // Sept 2026
    ['एप्रिल २०२४', 'ऑक्टोबर २०२४', 'एप्रिल २०२५', 'ऑक्टोबर २०२५', 'एप्रिल २०२६', 'ऑक्टोबर २०२६']
  );
  assert.deepEqual(H.generateWqsPeriods(2024, new Date(2026, 8, 1)), ['एप्रिल २०२४', 'ऑक्टोबर २०२४', 'एप्रिल २०२५', 'ऑक्टोबर २०२५', 'एप्रिल २०२६', 'ऑक्टोबर २०२६']);
  assert.equal(getWqsEndDate('एप्रिल २०२६'), '३० एप्रिल २०२६');
  assert.equal(getWqsEndDate('ऑक्टोबर २०२६'), '३१ ऑक्टोबर २०२६');
  assert.equal(H.getWqsEndDate('ऑक्टोबर २०२६'), '३१ ऑक्टोबर २०२६');
});

test('WQS risk stratification bands', () => {
  assert.equal(calculateWqsRisk(0).code, 'LOW');
  assert.equal(calculateWqsRisk(29).code, 'LOW');
  assert.equal(calculateWqsRisk(30).code, 'MEDIUM');
  assert.equal(calculateWqsRisk(69).code, 'MEDIUM');
  assert.equal(calculateWqsRisk(70).code, 'HIGH');
  assert.equal(calculateWqsRisk(100).code, 'HIGH');
  assert.equal(H.calculateWqsRisk(29).marathi, 'सौम्य जोखीम');
  assert.equal(H.calculateWqsRisk(50).marathi, 'मध्यम जोखीम');
  assert.equal(H.calculateWqsRisk(85).marathi, 'तीव्र जोखीम');
});

test('WQS enriches Anujiv Tapasani active sources with village GP & population and filters surveyed entries cleanly', () => {
  const rawSources = [
    { id: '1', sourceCode: 'WS-1', subcenter: 'भादा', village: 'भादा', sourceType: 'हातपंप', sourceName: 'शाळेजवळील हातपंप', status: 'Active' },
    { id: '2', sourceCode: 'WS-2', subcenter: 'भादा', village: 'भादा', sourceType: 'विहीर', sourceName: 'मुख्य विहीर', status: 'Active' },
    { id: '3', sourceCode: 'WS-3', subcenter: 'भादा', village: 'भादा', sourceType: 'हातपंप', sourceName: 'मुख्य विहीर', status: 'Active' },
    { id: '4', sourceCode: 'WS-4', subcenter: 'भादा', village: 'भादा', sourceType: 'नळ योजना', sourceName: 'बंद नळ योजना', status: 'Inactive' },
    null
  ];
  const villages = [
    { villageName: 'भादा', subcenter: 'भादा', gramPanchayat: 'भादा ग्रा.पं.', population: 4200 }
  ];

  const enriched = enrichAnujivSourcesForWqs(rawSources, villages);
  assert.equal(enriched.length, 3);
  assert.equal(enriched[0].formType, 'B');
  assert.equal(enriched[0].gramPanchayat, 'भादा ग्रा.पं.');
  assert.equal(enriched[0].villagePopulation, 4200);
  assert.equal(enriched[1].formType, 'C');
  assert.equal(enriched[2].formType, 'B');

  assert.equal(H.enrichAnujivSourcesForWqs(rawSources, villages).length, 3);

  const surveys = [
    { surveyPeriod: 'एप्रिल २०२६', village: 'भादा', formType: 'C', sourceName: 'मुख्य विहीर' }
  ];
  // Form C "मुख्य विहीर" was surveyed, so excluded from Form C remaining list
  const remC = filterRemainingSourcesForSurvey({ sources: enriched, surveys, period: 'एप्रिल २०२६', subcenter: 'भादा', village: 'भादा', formType: 'C' });
  assert.equal(remC.length, 0);
  // Same sourceName under Form B is NOT surveyed and must still appear
  const remB = filterRemainingSourcesForSurvey({ sources: enriched, surveys, period: 'एप्रिल २०२६', subcenter: 'भादा', village: 'भादा', formType: 'B' });
  assert.equal(remB.length, 2);
});

test('WQS survey validation rejects depPop > villagePop and invalid question scores, and computes valid payload', () => {
  const validScoresB = WQS_QUESTIONS.B.map((q, idx) => (idx < 3 ? q.marks : 0)); // 15 + 5 + 10 = 30 -> मध्यम जोखीम
  const badPop = validateAndCreateWqsSurvey({
    surveyPeriod: 'एप्रिल २०२६',
    formType: 'B',
    subcenter: 'भादा',
    village: 'भादा',
    sourceName: 'शाळेजवळील हातपंप',
    villagePopulation: 1000,
    dependentHouses: 250,
    dependentPopulation: 1200,
    questionScores: validScoresB
  });
  assert.equal(badPop.ok, false);

  const badQuestionCount = validateAndCreateWqsSurvey({
    surveyPeriod: 'एप्रिल २०२६',
    formType: 'A',
    subcenter: 'भादा',
    village: 'भादा',
    sourceName: 'मुख्य नळ योजना',
    villagePopulation: 1000,
    dependentHouses: 100,
    dependentPopulation: 500,
    questionScores: [0, 0, 0]
  });
  assert.equal(badQuestionCount.ok, false);

  const badQuestionMarks = validateAndCreateWqsSurvey({
    surveyPeriod: 'एप्रिल २०२६',
    formType: 'B',
    subcenter: 'भादा',
    village: 'भादा',
    sourceName: 'शाळेजवळील हातपंप',
    villagePopulation: 1000,
    dependentHouses: 100,
    dependentPopulation: 500,
    questionScores: WQS_QUESTIONS.B.map(() => 99)
  });
  assert.equal(badQuestionMarks.ok, false);

  const okServer = validateAndCreateWqsSurvey({
    surveyPeriod: 'एप्रिल २०२६',
    formType: 'B',
    subcenter: 'भादा',
    village: 'भादा',
    gramPanchayat: 'भादा',
    sourceName: 'शाळेजवळील हातपंप',
    sourceType: 'हातपंप',
    villagePopulation: 4200,
    dependentHouses: 80,
    dependentPopulation: 400,
    questionScores: validScoresB
  });
  assert.equal(okServer.ok, true);
  assert.equal(okServer.survey.totalScore, 30);
  assert.equal(okServer.survey.riskLevel, 'मध्यम जोखीम');

  const okStatic = H.validateAndCreateWqsSurvey({
    surveyPeriod: 'एप्रिल २०२६',
    formType: 'B',
    subcenter: 'भादा',
    village: 'भादा',
    gramPanchayat: 'भादा',
    sourceName: 'शाळेजवळील हातपंप',
    sourceType: 'हातपंप',
    villagePopulation: 4200,
    dependentHouses: 80,
    dependentPopulation: 400,
    questionScores: validScoresB
  });
  assert.equal(okStatic.ok, true);
  assert.equal(okStatic.survey.totalScore, 30);
  assert.equal(okStatic.survey.riskLevel, 'मध्यम जोखीम');

  // DB mapper round-trip
  const dbRow = H.mapWqsSurveyToDb(okStatic.survey);
  const restored = H.mapDbRowToWqsSurvey(dbRow);
  assert.equal(restored.id, okStatic.survey.id);
  assert.equal(restored.totalScore, 30);
  assert.deepEqual(restored.questionScores, validScoresB);
});

test('WQS village color rule (70% threshold & plurality), pending cert, source list, and 4-sheet Excel builder', () => {
  assert.equal(determineVillageCardColor({ popGreen: 700, popYellow: 200, popRed: 100, totalPop: 1000 }), 'Green');
  assert.equal(determineVillageCardColor({ popGreen: 100, popYellow: 750, popRed: 150, totalPop: 1000 }), 'Yellow');
  assert.equal(determineVillageCardColor({ popGreen: 100, popYellow: 200, popRed: 700, totalPop: 1000 }), 'Red');
  assert.equal(determineVillageCardColor({ popGreen: 300, popYellow: 300, popRed: 400, totalPop: 1000 }), 'Red');
  assert.equal(H.determineVillageCardColor({ popGreen: 100, popYellow: 500, popRed: 400, totalPop: 1000 }), 'Yellow');

  const sources = [
    { id: '1', sourceCode: 'WS-1', subcenter: 'भादा', gramPanchayat: 'भादा', village: 'भादा', sourceType: 'नळ योजना', sourceName: 'नळ १', formType: 'A' },
    { id: '2', sourceCode: 'WS-2', subcenter: 'भादा', gramPanchayat: 'भादा', village: 'भादा', sourceType: 'हातपंप', sourceName: 'हातपंप १', formType: 'B' },
    { id: '3', sourceCode: 'WS-3', subcenter: 'भादा', gramPanchayat: 'भादा', village: 'भादा', sourceType: 'विहीर', sourceName: 'विहीर १', formType: 'C' }
  ];
  const surveys = [
    {
      id: 'WQS_1',
      surveyPeriod: 'एप्रिल २०२६',
      formType: 'A',
      phc: 'प्रा. आ. केंद्र भादा',
      subcenter: 'भादा',
      gramPanchayat: 'भादा',
      village: 'भादा',
      sourceCode: 'WS-1',
      sourceName: 'नळ १',
      sourceType: 'नळ योजना',
      villagePopulation: 2000,
      dependentHouses: 200,
      dependentPopulation: 1000,
      totalScore: 75,
      riskLevel: 'तीव्र जोखीम',
      questionScores: WQS_QUESTIONS.A.map((q, i) => (i < 5 ? q.marks : 0))
    }
  ];

  const pending = buildPendingCertificateData({ sources, surveys, period: 'एप्रिल २०२६', subcenter: 'भादा' });
  assert.equal(pending.counts.total, 2);
  assert.equal(pending.counts.A, 0);
  assert.equal(pending.counts.B, 1);
  assert.equal(pending.counts.C, 1);

  const srcList = buildSourceListData({ sources, subcenter: 'भादा' });
  assert.equal(srcList.counts.total, 3);

  const card = buildVillageQualityCardData({ sources, surveys, period: 'एप्रिल २०२६', subcenter: 'भादा', village: 'भादा' });
  assert.ok(card);
  assert.equal(card.cardColor, 'Red');
  assert.equal(card.cardNameMarathi, 'लाल कार्ड');

  const excel = buildFinalExcelSheetsData({ sources, surveys, period: 'एप्रिल २०२६' });
  assert.equal(excel.rowsA.length, 3); // 2 header rows + 1 Form A survey
  assert.equal(excel.rowsB.length, 2); // 2 header rows + 0 Form B
  assert.equal(excel.rowsC.length, 2);
  assert.equal(excel.rowsSummary.length, 5); // 4 header rows + 1 village summary row
  assert.deepEqual(excel.rowsSummary[4].slice(4), ['--', '--', '✔']);

  const staticExcel = H.buildFinalExcelSheetsData({ sources, surveys, period: 'एप्रिल २०२६' });
  assert.deepEqual(staticExcel.rowsSummary, excel.rowsSummary);
});
