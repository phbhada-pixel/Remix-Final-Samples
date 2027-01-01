import test from 'node:test';
import assert from 'node:assert/strict';

import {
  EXAMINATION_STATUSES,
  EXAMINATION_TYPES,
  buildDualExaminationRecords,
  buildSingleExaminationRecord,
  buildExaminationIds,
  buildExaminationLabFormHtml,
  buildExaminationStickersHtml,
  canTransitionStatus,
  computeDualDashboardMetrics,
  deriveOverallSampleStatus,
  escapeHtml,
  findDuplicateRegistration,
  generateUniqueSampleId,
  isValidExaminationId,
  isValidIsoDate,
  isValidSampleId,
  normalizeExaminationType,
  validateWaterReportFile
} from '../services/waterSampleWorkflow.js';

import {
  isValidWaterSampleGasUrl,
  uploadWaterSampleReportToDrive,
  getWaterSampleReportFromDrive,
  downloadWaterSampleReportFromDrive,
  listWaterSampleReportsFromDrive,
  deleteWaterSampleReportFromDrive
} from '../services/waterSampleDrive.js';

import {
  BIS_CHEMICAL_PARAMETERS,
  buildChemicalRegisterPrintHtml,
  buildChemicalReportHtml,
  evaluateChemicalParameter,
  evaluateChemicalReport,
  groupChemicalRegisterByBatchDate,
  normalizeChemicalReportInput,
  safeExcelCell
} from '../services/waterSampleChemical.js';

test('defines mandatory Bacteriological & Chemical examination types and all 7 statuses', () => {
  assert.equal(EXAMINATION_TYPES.BACTERIOLOGICAL, 'Bacteriological');
  assert.equal(EXAMINATION_TYPES.CHEMICAL, 'Chemical');
  assert.deepEqual(EXAMINATION_STATUSES, [
    'Pending',
    'Form Generated',
    'Sticker Printed',
    'Sent to Laboratory',
    'Report Received',
    'Report Uploaded',
    'Completed'
  ]);
  assert.equal(normalizeExaminationType('bio'), 'Bacteriological');
  assert.equal(normalizeExaminationType('chem'), 'Chemical');
  assert.equal(normalizeExaminationType('', 'WS-2026-001-BIO'), 'Bacteriological');
  assert.equal(normalizeExaminationType('', 'WS-2026-001-CHEM'), 'Chemical');
});

test('generates WS-YYYY-NNN Sample ID and auto-creates exactly 2 independent examinations (-BIO & -CHEM)', () => {
  const used = new Set(['WS-2026-001']);
  const id2 = generateUniqueSampleId('2026-12-30', used, 1);
  const id3 = generateUniqueSampleId('2026-12-30', used, 1);
  assert.equal(id2, 'WS-2026-002');
  assert.equal(id3, 'WS-2026-003');
  assert.equal(isValidSampleId(id2), true);
  assert.equal(isValidIsoDate('2026-12-30'), true);
  assert.equal(isValidIsoDate('2026-02-31'), false);

  const pair = buildExaminationIds('WS-2026-001');
  assert.equal(pair.bacteriological, 'WS-2026-001-BIO');
  assert.equal(pair.chemical, 'WS-2026-001-CHEM');
  assert.equal(isValidExaminationId(pair.bacteriological), true);
  assert.equal(isValidExaminationId(pair.chemical), true);

  const records = buildDualExaminationRecords('WS-2026-001', 'Dr. Patil');
  assert.equal(records.length, 2);
  assert.deepEqual(records.map((r) => r.examination_id), ['WS-2026-001-BIO', 'WS-2026-001-CHEM']);
  assert.deepEqual(records.map((r) => r.examination_type), ['Bacteriological', 'Chemical']);
  assert.ok(records.every((r) => r.sample_id === 'WS-2026-001' && r.status === 'Pending'));
});

test('enforces independent transitions and strict dual-report completion logic', () => {
  assert.equal(canTransitionStatus('Pending', 'Form Generated'), true);
  assert.equal(canTransitionStatus('Form Generated', 'Sticker Printed'), true);
  assert.equal(canTransitionStatus('Sticker Printed', 'Sent to Laboratory'), true);
  assert.equal(canTransitionStatus('Sent to Laboratory', 'Report Received'), true);
  assert.equal(canTransitionStatus('Report Received', 'Report Uploaded'), true);
  assert.equal(canTransitionStatus('Report Uploaded', 'Completed'), true);
  assert.equal(canTransitionStatus('Pending', 'Completed'), false);
  assert.equal(canTransitionStatus('Completed', 'Pending'), false);

  // Overall sample completion rules
  assert.equal(deriveOverallSampleStatus({ status: 'Pending' }, { status: 'Pending' }, false, false), 'Pending');
  assert.equal(deriveOverallSampleStatus({ status: 'Form Generated' }, { status: 'Pending' }, false, false), 'In Progress');
  // Only BIO uploaded -> MUST stay In Progress
  assert.equal(deriveOverallSampleStatus({ status: 'Completed' }, { status: 'Sent to Laboratory' }, true, false), 'In Progress');
  // Only CHEM uploaded -> MUST stay In Progress
  assert.equal(deriveOverallSampleStatus({ status: 'Pending' }, { status: 'Report Uploaded' }, false, true), 'In Progress');
  // BOTH reports uploaded -> Completed!
  assert.equal(deriveOverallSampleStatus({ status: 'Report Uploaded' }, { status: 'Report Uploaded' }, true, true), 'Completed');

  // Independent Chemical-only sample completes as soon as Chemical report is uploaded
  const chemOnly = buildSingleExaminationRecord('WS-2026-099', 'Chemical', 'PHC Staff');
  assert.equal(chemOnly.examination_id, 'WS-2026-099-CHEM');
  assert.equal(chemOnly.examination_type, 'Chemical');
  assert.equal(deriveOverallSampleStatus(null, { status: 'Pending' }, false, false), 'Pending');
  assert.equal(deriveOverallSampleStatus(null, { status: 'Sent to Laboratory' }, false, false), 'In Progress');
  assert.equal(deriveOverallSampleStatus(null, { status: 'Report Uploaded' }, false, true), 'Completed');

  // Independent Bacteriological-only sample completes as soon as BIO report is uploaded
  const bioOnly = buildSingleExaminationRecord('WS-2026-100', 'Bacteriological', 'PHC Staff');
  assert.equal(bioOnly.examination_id, 'WS-2026-100-BIO');
  assert.equal(bioOnly.examination_type, 'Bacteriological');
  assert.equal(deriveOverallSampleStatus({ status: 'Report Uploaded' }, null, true, false), 'Completed');
});

test('prevents duplicate water source registration on same date', () => {
  const existing = [{ sample_id: 'WS-2026-001', water_source_id: 'SRC-101', collection_date: '2026-12-30' }];
  assert.equal(findDuplicateRegistration(existing, 'SRC-101', '2026-12-30')?.sample_id, 'WS-2026-001');
  assert.equal(findDuplicateRegistration(existing, 'SRC-101', '2026-12-31'), null);
});

test('computes all 8 dual-testing dashboard KPIs with subcenter filtering', () => {
  const samples = [
    { sample_id: 'WS-2026-001', subcenter_name: 'भादा', village: 'भादा', water_source_name: 'Well 1', collection_date: '2026-12-10', status: 'Completed' },
    { sample_id: 'WS-2026-002', subcenter_name: 'भादा', village: 'भादा', water_source_name: 'Tap 1', collection_date: '2026-12-12', status: 'In Progress' },
    { sample_id: 'WS-2026-003', subcenter_name: 'आलमला', village: 'आलमला', water_source_name: 'RO 1', collection_date: '2026-12-15', status: 'Pending' }
  ];
  const examinations = [
    { sample_id: 'WS-2026-001', examination_id: 'WS-2026-001-BIO', examination_type: 'Bacteriological', status: 'Completed' },
    { sample_id: 'WS-2026-001', examination_id: 'WS-2026-001-CHEM', examination_type: 'Chemical', status: 'Completed' },
    { sample_id: 'WS-2026-002', examination_id: 'WS-2026-002-BIO', examination_type: 'Bacteriological', status: 'Report Uploaded' },
    { sample_id: 'WS-2026-002', examination_id: 'WS-2026-002-CHEM', examination_type: 'Chemical', status: 'Sent to Laboratory' },
    { sample_id: 'WS-2026-003', examination_id: 'WS-2026-003-BIO', examination_type: 'Bacteriological', status: 'Pending' },
    { sample_id: 'WS-2026-003', examination_id: 'WS-2026-003-CHEM', examination_type: 'Chemical', status: 'Pending' }
  ];
  const reports = [
    { sample_id: 'WS-2026-001', examination_id: 'WS-2026-001-BIO', examination_type: 'Bacteriological', is_active: true },
    { sample_id: 'WS-2026-001', examination_id: 'WS-2026-001-CHEM', examination_type: 'Chemical', is_active: true },
    { sample_id: 'WS-2026-002', examination_id: 'WS-2026-002-BIO', examination_type: 'Bacteriological', is_active: true }
  ];

  const all = computeDualDashboardMetrics(samples, examinations, reports, {});
  assert.equal(all.metrics.totalWaterSamples, 3);
  assert.equal(all.metrics.totalBacteriologicalExaminations, 3);
  assert.equal(all.metrics.totalChemicalExaminations, 3);
  assert.equal(all.metrics.bacteriologicalReportsPending, 1);
  assert.equal(all.metrics.chemicalReportsPending, 2);
  assert.equal(all.metrics.bacteriologicalReportsUploaded, 2);
  assert.equal(all.metrics.chemicalReportsUploaded, 1);
  assert.equal(all.metrics.fullyCompletedSamples, 1);

  const bhada = computeDualDashboardMetrics(samples, examinations, reports, { subcenter: 'भादा' });
  assert.equal(bhada.metrics.totalWaterSamples, 2);
  assert.equal(bhada.metrics.bacteriologicalReportsUploaded, 2);
  assert.equal(bhada.metrics.chemicalReportsUploaded, 1);
  assert.equal(bhada.metrics.chemicalReportsPending, 1);
  assert.equal(bhada.metrics.fullyCompletedSamples, 1);
});

test('generates separate BIO & CHEM Test Request Forms and visually distinguished stickers with HTML escaping', () => {
  assert.equal(escapeHtml('<script>'), '&lt;script&gt;');
  const sample = {
    sample_id: 'WS-2026-001',
    subcenter_name: 'भादा <SC>',
    village: 'भादा',
    water_source_name: 'Tap "Main" & School',
    water_source_code: 'SRC-96',
    water_source_type: 'नळ योजना',
    collection_date: '2026-12-30'
  };
  const bioExam = { examination_id: 'WS-2026-001-BIO', examination_type: 'Bacteriological', status: 'Pending' };
  const chemExam = { examination_id: 'WS-2026-001-CHEM', examination_type: 'Chemical', status: 'Pending' };

  const bioForm = buildExaminationLabFormHtml(sample, bioExam);
  assert.ok(bioForm.includes('WS-2026-001'));
  assert.ok(bioForm.includes('WS-2026-001-BIO'));
  assert.ok(bioForm.includes('जैविक तपासणी'));
  assert.ok(bioForm.includes('Total Coliform'));
  assert.ok(!bioForm.includes('<SC>'));

  const chemForm = buildExaminationLabFormHtml(sample, chemExam);
  assert.ok(chemForm.includes('WS-2026-001-CHEM'));
  assert.ok(chemForm.includes('रासायनिक तपासणी'));
  assert.ok(chemForm.includes('Fluoride'));

  const stickers = buildExaminationStickersHtml([
    { sample, examination: bioExam },
    { sample, examination: chemExam }
  ]);
  assert.ok(stickers.includes('sticker-bio'));
  assert.ok(stickers.includes('sticker-chem'));
  assert.ok(stickers.includes('WS-2026-001-BIO'));
  assert.ok(stickers.includes('WS-2026-001-CHEM'));
});

test('validates PDF, JPG, JPEG, PNG magic bytes and rejects invalid files', () => {
  const pdfBuf = Buffer.from('%PDF-1.7\nhello', 'utf8');
  const jpgBuf = Buffer.from([0xFF, 0xD8, 0xFF, 0xE0, 0x00, 0x10]);
  const pngBuf = Buffer.from([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A]);
  assert.equal(validateWaterReportFile({ fileName: 'bio.pdf', buffer: pdfBuf }).valid, true);
  assert.equal(validateWaterReportFile({ fileName: 'chem.jpg', buffer: jpgBuf }).valid, true);
  assert.equal(validateWaterReportFile({ fileName: 'chem.png', buffer: pngBuf }).valid, true);
  assert.equal(validateWaterReportFile({ fileName: 'fake.pdf', buffer: Buffer.from('nope') }).valid, false);
  assert.equal(validateWaterReportFile({ fileName: 'bad.webp', buffer: Buffer.from('RIFFxxxxWEBP') }).valid, false);
});

test('routes BIO and CHEM uploads to separate Drive folders via token-authenticated GAS proxy', async () => {
  assert.equal(isValidWaterSampleGasUrl('https://script.google.com/macros/s/AKfycbx1234567890abcd/exec'), true);
  assert.equal(isValidWaterSampleGasUrl('https://evil.example.com/macros/s/AKfycbx1234567890abcd/exec'), false);

  const calls = [];
  const pdfBuf = Buffer.from('%PDF-1.4\nreport', 'utf8');
  const mockConfig = {
    configured: true,
    urlConfigured: true,
    tokenConfigured: true,
    url: 'https://script.google.com/macros/s/AKfycbx1234567890abcd/exec',
    token: 'test-secret'
  };
  const mockFetch = async (_url, init) => {
    const body = JSON.parse(init.body);
    calls.push(body);
    if (body.action === 'uploadWaterSampleReport') {
      const folder = `Water Sample Reports/${body.examinationType}/2026/12`;
      return {
        ok: true,
        text: async () => JSON.stringify({
          success: true,
          driveFileId: `file-${body.examinationId}`,
          driveFolderId: `folder-${body.examinationType}`,
          folderPath: folder,
          fileName: body.fileName,
          savedFileName: `${body.examinationId}.pdf`,
          mimeType: 'application/pdf',
          fileSizeBytes: pdfBuf.length,
          fileSize: '0.1 KB',
          uploadedAt: '2026-12-30T10:00:00.000Z',
          uploadedBy: 'nhpbhada@gmail.com'
        })
      };
    }
    if (body.action === 'getWaterSampleReport') return { ok: true, text: async () => JSON.stringify({ success: true, report: { driveFileId: body.driveFileId, isPrivate: true } }) };
    if (body.action === 'downloadWaterSampleReport') return { ok: true, text: async () => JSON.stringify({ success: true, report: { driveFileId: body.driveFileId }, base64Data: pdfBuf.toString('base64') }) };
    if (body.action === 'listWaterSampleReports') return { ok: true, text: async () => JSON.stringify({ success: true, folderName: 'Water Sample Reports', reports: [] }) };
    return { ok: true, text: async () => JSON.stringify({ success: true, driveFileId: body.driveFileId, trashed: true }) };
  };

  const bioUp = await uploadWaterSampleReportToDrive({
    sampleId: 'WS-2026-001',
    examinationId: 'WS-2026-001-BIO',
    examinationType: 'Bacteriological',
    fileName: 'bio.pdf',
    fileBuffer: pdfBuf
  }, { fetchImpl: mockFetch, config: mockConfig });
  assert.equal(bioUp.folderPath, 'Water Sample Reports/Bacteriological/2026/12');
  assert.equal(bioUp.examinationId, 'WS-2026-001-BIO');

  const chemUp = await uploadWaterSampleReportToDrive({
    sampleId: 'WS-2026-001',
    examinationId: 'WS-2026-001-CHEM',
    examinationType: 'Chemical',
    fileName: 'chem.pdf',
    fileBuffer: pdfBuf
  }, { fetchImpl: mockFetch, config: mockConfig });
  assert.equal(chemUp.folderPath, 'Water Sample Reports/Chemical/2026/12');
  assert.equal(chemUp.examinationId, 'WS-2026-001-CHEM');

  await getWaterSampleReportFromDrive('file-WS-2026-001-BIO', { fetchImpl: mockFetch, config: mockConfig });
  const dl = await downloadWaterSampleReportFromDrive('file-WS-2026-001-CHEM', { fetchImpl: mockFetch, config: mockConfig });
  assert.deepEqual(dl.buffer, pdfBuf);
  await listWaterSampleReportsFromDrive({ sampleId: 'WS-2026-001' }, { fetchImpl: mockFetch, config: mockConfig });
  await deleteWaterSampleReportFromDrive('file-WS-2026-001-BIO', { fetchImpl: mockFetch, config: mockConfig });

  assert.equal(calls.length, 6);
  assert.ok(calls.every((c) => c.token === 'test-secret'));
});

test('evaluates attached DPHL Latur Jamphal Z.P. School Borewell values against BIS 10500:2012', () => {
  assert.equal(BIS_CHEMICAL_PARAMETERS.length, 12);

  const jamphalValues = {
    physicalAppearance: 'Clear',
    odour: 'Agreeable',
    turbidity: 1.10,
    ph: 7.6,
    chlorides: 419.86,
    nitrates: 17.08,
    totalHardness: 524,
    alkalinity: 284,
    tds: 980,
    iron: 0.126,
    fluoride: 0.342,
    otherTests: ''
  };

  const result = evaluateChemicalReport(jamphalValues);
  assert.equal(result.remarkCategory, 'B');
  assert.equal(result.chemicalResult, 'Potable (Above Desirable)');
  assert.deepEqual(result.parametersAboveDesirable, [
    'Turbidity',
    'Chlorides',
    'Total Hardness',
    'Alkalinity',
    'TDS'
  ]);
  assert.deepEqual(result.parametersExceedingPermissible, []);
  assert.equal(result.evaluations.ph.status, 'within_desirable');
  assert.equal(result.evaluations.nitrates.status, 'within_desirable');
  assert.equal(result.evaluations.iron.status, 'within_desirable');
  assert.equal(result.evaluations.fluoride.status, 'within_desirable');
});

test('classifies Category A (Potable) and Category C (Non-Potable) triggers correctly', () => {
  const potable = evaluateChemicalReport({
    physicalAppearance: 'Clear',
    odour: 'Agreeable',
    turbidity: 0.5,
    ph: 7.2,
    chlorides: 100,
    nitrates: 12,
    totalHardness: 120,
    alkalinity: 110,
    tds: 280,
    iron: 0.1,
    fluoride: 0.5
  });
  assert.equal(potable.remarkCategory, 'A');
  assert.equal(potable.chemicalResult, 'Potable');

  // No-relaxation & permissible-limit breaches must trigger Category C
  assert.equal(evaluateChemicalParameter('ph', 6.2).status, 'exceeds_permissible');
  assert.equal(evaluateChemicalParameter('ph', 8.9).status, 'exceeds_permissible');
  assert.equal(evaluateChemicalParameter('nitrates', 45.1).status, 'exceeds_permissible');
  assert.equal(evaluateChemicalParameter('iron', 0.31).status, 'exceeds_permissible');
  assert.equal(evaluateChemicalParameter('fluoride', 1.55).status, 'exceeds_permissible');
  assert.equal(evaluateChemicalParameter('tds', 2100).status, 'exceeds_permissible');
  assert.equal(evaluateChemicalParameter('odour', 'Unagreeable').status, 'exceeds_permissible');

  const nonPotable = evaluateChemicalReport({
    ph: 6.2,
    nitrates: 55,
    tds: 2100
  });
  assert.equal(nonPotable.remarkCategory, 'C');
  assert.equal(nonPotable.chemicalResult, 'Non-Potable');
  assert.ok(nonPotable.parametersExceedingPermissible.includes('pH Value'));
  assert.ok(nonPotable.parametersExceedingPermissible.includes('Nitrates'));
  assert.ok(nonPotable.parametersExceedingPermissible.includes('TDS'));

  const pending = evaluateChemicalReport({});
  assert.equal(pending.chemicalResult, 'Pending');
});

test('normalizes inputs safely and renders XSS-escaped 2-page DPHL Latur HTML report', () => {
  const norm = normalizeChemicalReportInput({
    labRefNo: 'DPHL/WG/68/3289/2026',
    reportDate: '2026-10-28',
    sampleLabel: '<script>alert(1)</script> Jamphal',
    turbidity: 'bad-num',
    chlorides: '419.86',
    remarkCategory: 'A'
  });
  assert.equal(norm.values.turbidity, null);
  assert.equal(norm.values.chlorides, 419.86);
  assert.equal(norm.remarkCategory, 'A');
  assert.equal(norm.chemicalResult, 'Potable');

  const html = buildChemicalReportHtml(
    { sample_id: 'WS-2026-001', collection_date: '2026-10-21', village: 'जामफळ' },
    { examination_id: 'WS-2026-001-CHEM', examination_type: 'Chemical' },
    {
      labRefNo: 'DPHL/WG/68/3289/2026',
      reportDate: '2026-10-28',
      dateOfReceipt: '2026-10-21',
      dateOfExamination: '21/10/2026 onwards',
      sampleLabel: '<script>alert(1)</script> Jamphal Z.P. शाळा',
      physicalAppearance: 'Clear',
      odour: 'Agreeable',
      turbidity: 1.10,
      ph: 7.6,
      chlorides: 419.86,
      nitrates: 17.08,
      totalHardness: 524,
      alkalinity: 284,
      tds: 980,
      iron: 0.126,
      fluoride: 0.342
    }
  );
  assert.ok(html.includes('BIS Specification 10500 : 2012'));
  assert.ok(html.includes('DPHL/WG/68/3289/2026'));
  assert.ok(html.includes('Chief Bacteriologist'));
  assert.ok(html.includes('REMARKS'));
  assert.ok(html.includes('WS-2026-001-CHEM'));
  assert.ok(!html.includes('<script>alert(1)</script>'));
  assert.ok(html.includes('&lt;script&gt;alert(1)&lt;/script&gt;'));
});

test('neutralizes Excel formula injection in safeExcelCell while preserving finite numbers', () => {
  assert.equal(safeExcelCell('=SUM(A1:A2)'), "'=SUM(A1:A2)");
  assert.equal(safeExcelCell('+cmd|"/C calc"!A0'), "'+cmd|\"/C calc\"!A0");
  assert.equal(safeExcelCell('-1+2'), "'-1+2");
  assert.equal(safeExcelCell('@HYPERLINK("http://x")'), "'@HYPERLINK(\"http://x\")");
  assert.equal(safeExcelCell('\t=SUM(A1)'), "'=SUM(A1)");
  assert.equal(safeExcelCell('  भादा\nउपकेंद्र  '), 'भादा उपकेंद्र');
  assert.equal(safeExcelCell(7.6), 7.6);
  assert.equal(safeExcelCell(0), 0);
  assert.equal(safeExcelCell(Number.NaN), '');
  assert.equal(safeExcelCell(null), '');
  assert.equal(safeExcelCell(undefined), '');
});

test('groups Chemical Register batch/date-wise, excludes BIO exams, filters accurately, and renders XSS-safe A4 Landscape Govt HTML', () => {
  const samples = [
    { sample_id: 'WS-2026-001', subcenter_name: 'भादा', village: 'भादा', water_source_name: 'ZP School Borewell', water_source_type: 'बोअरवेल', collection_date: '2026-10-20' },
    { sample_id: 'WS-2026-002', subcenter_name: 'भादा', village: 'जामफळ', water_source_name: '<script>x</script> Tank', water_source_type: 'नळ योजना', collection_date: '2026-10-22' },
    { sample_id: 'WS-2026-003', subcenter_name: 'आलमला', village: 'आलमला', water_source_name: 'Village Well', water_source_type: 'विहीर', collection_date: '2026-10-25' }
  ];
  const examinations = [
    { sample_id: 'WS-2026-001', examination_id: 'WS-2026-001-BIO', examination_type: 'Bacteriological', status: 'Completed', dispatch_date: '2026-10-21' },
    { sample_id: 'WS-2026-001', examination_id: 'WS-2026-001-CHEM', examination_type: 'Chemical', status: 'Completed', dispatch_date: '2026-10-21' },
    { sample_id: 'WS-2026-002', examination_id: 'WS-2026-002-CHEM', examination_type: 'Chemical', status: 'Report Uploaded', dispatch_date: '2026-10-24' },
    { sample_id: 'WS-2026-003', examination_id: 'WS-2026-003-CHEM', examination_type: 'Chemical', status: 'Sent to Laboratory', dispatch_date: '2026-10-24' }
  ];
  const reports = [
    { examination_id: 'WS-2026-001-CHEM', drive_file_id: 'drv-1', file_name: 'chem-001.pdf', is_active: true },
    { examination_id: 'WS-2026-002-CHEM', drive_file_id: 'drv-2', file_name: 'chem-002.pdf', is_active: true }
  ];
  const chemicalResults = [
    { examination_id: 'WS-2026-001-CHEM', remark_category: 'A', lab_ref_no: 'DPHL/01', report_date: '2026-10-28', ph: 7.2, tds: 250, fluoride: 0.4 },
    { examination_id: 'WS-2026-002-CHEM', remark_category: 'B', lab_ref_no: 'DPHL/02', report_date: '2026-10-29', ph: 7.6, total_hardness: 524, parameters_above_desirable: ['Total Hardness'] }
  ];

  const all = groupChemicalRegisterByBatchDate(samples, examinations, reports, chemicalResults, {});
  assert.equal(all.summary.totalSamples, 3);
  assert.equal(all.summary.batchCount, 2);
  assert.equal(all.summary.reportsUploaded, 2);
  assert.equal(all.summary.pendingReports, 1);
  assert.equal(all.summary.categoryA, 1);
  assert.equal(all.summary.categoryB, 1);
  assert.equal(all.summary.categoryC, 0);
  // Newest batch date first (2026-10-24 before 2026-10-21)
  assert.equal(all.batches[0].batchDate, '2026-10-24');
  assert.equal(all.batches[0].batchCode, 'CHEM-20261024');
  assert.deepEqual(all.batches[0].rows.map((r) => r.srNo), [1, 2]);
  assert.deepEqual(all.batches[0].rows.map((r) => r.examinationId), ['WS-2026-002-CHEM', 'WS-2026-003-CHEM']);
  assert.ok(all.rows.every((r) => r.examinationId.endsWith('-CHEM')));

  const subFiltered = groupChemicalRegisterByBatchDate(samples, examinations, reports, chemicalResults, { subcenter: 'भादा' });
  assert.equal(subFiltered.summary.totalSamples, 2);

  const pendingFiltered = groupChemicalRegisterByBatchDate(samples, examinations, reports, chemicalResults, { category: 'PENDING' });
  assert.equal(pendingFiltered.summary.totalSamples, 1);
  assert.equal(pendingFiltered.rows[0].examinationId, 'WS-2026-003-CHEM');

  const html = buildChemicalRegisterPrintHtml(all, { subcenter: 'भादा' });
  assert.ok(html.includes('महाराष्ट्र शासन'));
  assert.ok(html.includes('ता. औसा, जि. लातूर'));
  assert.ok(html.includes('@page { size: A4 landscape'));
  assert.ok(html.includes('CHEM-20261024'));
  assert.ok(html.includes('तपासणी व प्रमाणित करणार'));
  assert.ok(!html.includes('<script>x</script>'));
  assert.ok(html.includes('&lt;script&gt;x&lt;/script&gt;'));
});
