import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

import {
  nwbdcpSampleDispatches,
  dispatchWaterSamples as serverDispatchWaterSamples,
  getDispatchedSamples as serverGetDispatchedSamples,
  updateLabResults as serverUpdateLabResults,
  generateNwbdcpReports as serverGenerateNwbdcpReports
} from '../services/nwbdcpStore.js';
import {
  mapSampleDispatchToDb,
  mapDbToSampleDispatch
} from '../services/supabaseStore.js';

function loadStaticHelpers() {
  const code = fs.readFileSync('static-helpers.js', 'utf8');
  const context = { window: {}, globalThis: {} };
  context.window = context;
  context.globalThis = context;
  vm.runInNewContext(code, context);
  return context.StaticClientHelpers;
}

test('isSafeReportUrl allows safe http/https/relative paths and rejects dangerous URLs', () => {
  const H = loadStaticHelpers();
  assert.equal(H.isSafeReportUrl('https://drive.google.com/file/d/abc/view'), true);
  assert.equal(H.isSafeReportUrl('http://localhost:3000/api/nwbdcp/report-file/123'), true);
  assert.equal(H.isSafeReportUrl('/api/nwbdcp/report-file/123'), true);
  assert.equal(H.isSafeReportUrl('javascript:alert(1)'), false);
  assert.equal(H.isSafeReportUrl('data:text/html,<script>alert(1)</script>'), false);
  assert.equal(H.isSafeReportUrl('//evil.example.com/report.pdf'), false);
  assert.equal(H.isSafeReportUrl(''), false);
});

test('StaticClientHelpers dispatchWaterSamples blocks same-date duplicates by ID or normalized name+village', () => {
  const H = loadStaticHelpers();
  const state = { sampleDispatches: [], auditLogs: [] };

  const first = H.dispatchWaterSamples(state, {
    dispatchDate: '2026-12-31',
    collectionDate: '2026-12-31',
    selectedSources: [
      { id: 'SRC-1', subcenter: 'शिवली', village: 'जायफळ', sourceName: 'अंदोरा रोड विहीर', sourceType: 'विहीर' },
      { id: 'SRC-2', subcenter: 'शिवली', village: 'जायफळ', sourceName: 'जि.प. शाळा पंप', sourceType: 'विद्युत पंप' }
    ]
  }, 'Tester');

  assert.equal(first.success, true);
  assert.equal(first.dispatchedCount, 2);
  assert.equal(first.skippedCount, 0);
  assert.equal(state.sampleDispatches[0].dispatchSrNo, 1);
  assert.equal(state.sampleDispatches[1].dispatchSrNo, 2);

  // Repeat exact sourceId + normalized name/village with extra spaces on same date, plus 1 new source
  const second = H.dispatchWaterSamples(state, {
    dispatchDate: '2026-12-31',
    collectionDate: '2026-12-31',
    selectedSources: [
      { id: 'SRC-1', subcenter: 'शिवली', village: 'जायफळ', sourceName: 'अंदोरा रोड विहीर', sourceType: 'विहीर' },
      { id: 'SRC-DIFFERENT-ID', subcenter: 'शिवली', village: '  जायफळ ', sourceName: 'जि.प.   शाळा पंप', sourceType: 'विद्युत पंप' },
      { id: 'SRC-3', subcenter: 'शिवली', village: 'जायफळ', sourceName: 'ग्रामपंचायत नळ योजना', sourceType: 'सार्वजनिक पाणीपुरवठा योजना (नळ योजना)' }
    ]
  }, 'Tester');

  assert.equal(second.success, true);
  assert.equal(second.dispatchedCount, 1);
  assert.equal(second.skippedCount, 2);
  assert.equal(second.skippedDuplicates.length, 2);
  assert.equal(state.sampleDispatches.length, 3);
  assert.equal(state.sampleDispatches[2].dispatchSrNo, 3);

  // All duplicates on same date must fail gracefully
  const allDup = H.dispatchWaterSamples(state, {
    dispatchDate: '2026-12-31',
    selectedSources: [
      { id: 'SRC-1', subcenter: 'शिवली', village: 'जायफळ', sourceName: 'अंदोरा रोड विहीर', sourceType: 'विहीर' }
    ]
  }, 'Tester');
  assert.equal(allDup.success, false);
  assert.equal(allDup.skippedCount, 1);

  // Same source on a DIFFERENT date must succeed with fresh Sr No 1
  const nextDay = H.dispatchWaterSamples(state, {
    dispatchDate: '2027-01-01',
    selectedSources: [
      { id: 'SRC-1', subcenter: 'शिवली', village: 'जायफळ', sourceName: 'अंदोरा रोड विहीर', sourceType: 'विहीर' }
    ]
  }, 'Tester');
  assert.equal(nextDay.success, true);
  assert.equal(nextDay.dispatchedCount, 1);
  assert.equal(nextDay.records[0].dispatchSrNo, 1);
});

test('groupNwbdcpSamplesByBatchDate groups descending by date, ascending by Sr No, and dedupes safe report links', () => {
  const H = loadStaticHelpers();
  const groups = H.groupNwbdcpSamplesByBatchDate([
    { sampleId: 'NWBDCP-20261231-0002', dispatchDate: '2026-12-31', dispatchSrNo: 2, result: 'पिण्यास अयोग्य', reportFileUrl: 'https://example.com/r1.pdf', reportFileName: 'r1.pdf' },
    { sampleId: 'NWBDCP-20261231-0001', dispatchDate: '2026-12-31', dispatchSrNo: 1, result: 'पिण्यास योग्य', reportFileUrl: 'https://example.com/r1.pdf', reportFileName: 'r1.pdf' },
    { sampleId: 'NWBDCP-20270102-0001', dispatchDate: '2027-01-02', dispatchSrNo: 1, result: 'अहवाल अप्राप्त', reportFileUrl: 'javascript:alert(1)' },
    { sampleId: 'NWBDCP-20270102-0002', dispatchDate: '2027-01-02', dispatchSrNo: 2, result: 'पिण्यास योग्य', reportFileUrl: '/api/nwbdcp/report-file/99', reportFileName: 'jan-rep.pdf' }
  ]);

  assert.equal(groups.length, 2);
  assert.equal(groups[0].dispatchDate, '2027-01-02');
  assert.equal(groups[0].batchCode, 'B-20270102');
  assert.equal(groups[0].batchNumber, 2);
  assert.equal(groups[0].suitable, 1);
  assert.equal(groups[0].awaited, 1);
  assert.equal(groups[0].reportUploadedCount, 1);
  assert.equal(groups[0].reportLinks.length, 1);
  assert.equal(groups[0].reportLinks[0].url, '/api/nwbdcp/report-file/99');

  assert.equal(groups[1].dispatchDate, '2026-12-31');
  assert.equal(groups[1].batchCode, 'B-20261231');
  assert.equal(groups[1].batchNumber, 1);
  assert.deepEqual(Array.from(groups[1].samples, s => s.dispatchSrNo), [1, 2]);
  assert.equal(groups[1].suitable, 1);
  assert.equal(groups[1].unsuitable, 1);
  assert.equal(groups[1].awaited, 0);
  assert.equal(groups[1].reportLinks.length, 1);
});

test('Backend nwbdcpStore blocks same-date duplicates and groups reports batch/date-wise safely', () => {
  const backup = [...nwbdcpSampleDispatches];
  nwbdcpSampleDispatches.length = 0;

  try {
    const first = serverDispatchWaterSamples({
      dispatchDate: '2026-12-31',
      collectionDate: '2026-12-31',
      selectedSources: [
        { id: 'TEST-SRC-1', subcenter: 'शिवली', village: 'जायफळ', sourceName: 'टेस्ट विहीर', sourceType: 'विहीर' }
      ]
    }, 'UnitTest');
    assert.equal(first.success, true);
    assert.equal(first.dispatchedCount, 1);

    const dupAndNew = serverDispatchWaterSamples({
      dispatchDate: '2026-12-31',
      collectionDate: '2026-12-31',
      selectedSources: [
        { id: 'TEST-SRC-99', subcenter: 'शिवली', village: ' जायफळ ', sourceName: 'टेस्ट   विहीर', sourceType: 'विहीर' },
        { id: 'TEST-SRC-2', subcenter: 'शिवली', village: 'जायफळ', sourceName: 'टेस्ट शाळा पंप', sourceType: 'विद्युत पंप' }
      ]
    }, 'UnitTest');
    assert.equal(dupAndNew.success, true);
    assert.equal(dupAndNew.dispatchedCount, 1);
    assert.equal(dupAndNew.skippedCount, 1);
    assert.equal(nwbdcpSampleDispatches.length, 2);

    nwbdcpSampleDispatches[0].result = 'पिण्यास योग्य';
    nwbdcpSampleDispatches[0].reportFileUrl = '//evil.example.com/bad.pdf';
    nwbdcpSampleDispatches[1].result = 'पिण्यास अयोग्य';
    nwbdcpSampleDispatches[1].reportFileUrl = 'https://drive.google.com/file/d/ok/view';
    nwbdcpSampleDispatches[1].reportFileName = 'lab.pdf';

    const report = serverGenerateNwbdcpReports('REGISTER', { year: '2026' });
    assert.equal(report.dateGroups.length, 1);
    const batch = report.dateGroups[0];
    assert.equal(batch.batchCode, 'B-20261231');
    assert.equal(batch.suitable, 1);
    assert.equal(batch.unsuitable, 1);
    assert.equal(batch.reportLinks.length, 1);
    assert.equal(batch.reportLinks[0].url, 'https://drive.google.com/file/d/ok/view');
    assert.deepEqual(batch.samples.map(s => s.dispatchSrNo), [1, 2]);
  } finally {
    nwbdcpSampleDispatches.length = 0;
    nwbdcpSampleDispatches.push(...backup);
  }
});

test('NWBDCP Excel export groups batch/date-wise with report URL column and uses Latur default lab', () => {
  const H = loadStaticHelpers();
  const state = {
    sampleDispatches: [
      { sampleId: 'NWBDCP-20261231-0002', dispatchDate: '2026-12-31', dispatchSrNo: 2, village: 'जायफळ', subcenter: 'शिवली', sourceName: 'शाळा पंप', result: 'पिण्यास योग्य', reportFileName: 'r2.pdf', reportFileUrl: 'https://drive.google.com/file/d/r2/view' },
      { sampleId: 'NWBDCP-20261231-0001', dispatchDate: '2026-12-31', dispatchSrNo: 1, village: 'जायफळ', subcenter: 'शिवली', sourceName: 'विहीर', result: 'अहवाल अप्राप्त', reportFileUrl: 'javascript:alert(1)' },
      { sampleId: 'NWBDCP-20270102-0001', dispatchDate: '2027-01-02', dispatchSrNo: 1, village: 'भादा', subcenter: 'भादा', sourceName: 'नळ योजना', result: 'पिण्यास अयोग्य', reportFileName: 'r1.pdf', reportFileUrl: '/api/nwbdcp/report-file/10' }
    ],
    auditLogs: []
  };

  const payload = H.buildStaticExportPayload('/api/export/nwbdcp-samples.xlsx', state);
  assert.equal(payload.sheetName, 'Sample_Register');
  assert.ok(payload.headers.some(h => h.includes('बॅच क्र.')));
  assert.ok(payload.headers.some(h => h.includes('अपलोड अहवाल लिंक')));
  assert.equal(payload.rows.length, 3);
  assert.equal(payload.rows[0][0], 'B-20270102');
  assert.equal(payload.rows[0][17], '/api/nwbdcp/report-file/10');
  assert.equal(payload.rows[1][0], 'B-20261231');
  assert.equal(payload.rows[1][2], 1);
  assert.equal(payload.rows[1][17], ''); // unsafe javascript: URL stripped
  assert.equal(payload.rows[2][2], 2);
  assert.equal(payload.rows[2][17], 'https://drive.google.com/file/d/r2/view');

  const dRes = H.dispatchWaterSamples({ sampleDispatches: [], auditLogs: [] }, {
    dispatchDate: '2027-01-05',
    selectedSources: [{ id: 'S-1', subcenter: 'भादा', village: 'भादा', sourceName: 'बोरवेल', sourceType: 'विद्युत पंप' }]
  }, 'Tester');
  assert.ok(dRes.records[0].labName.includes('लातूर'));
});

test('Shared water source supports separate BIO and CHEM dispatches on same date, individual Chemical BIS 10500 results, and Supabase round-trip', () => {
  const backup = [...nwbdcpSampleDispatches];
  nwbdcpSampleDispatches.length = 0;

  try {
    const sharedSource1 = { id: 'SRC-SHARED-1', subcenter: 'भादा', village: 'भादा', sourceName: 'शाळा बोरवेल', sourceType: 'विद्युत पंप' };
    const sharedSource2 = { id: 'SRC-SHARED-2', subcenter: 'भादा', village: 'जामफळ', sourceName: 'ग्रामपंचायत विहीर', sourceType: 'विहीर' };

    const bioRes = serverDispatchWaterSamples({
      dispatchDate: '2027-01-01',
      testType: 'BIO',
      selectedSources: [sharedSource1]
    }, 'UnitTest');
    assert.equal(bioRes.success, true);
    assert.ok(bioRes.samples[0].sampleId.startsWith('NWBDCP-20270101-'));

    // Same water source on same date for CHEMICAL MUST succeed separately
    const chemRes = serverDispatchWaterSamples({
      dispatchDate: '2027-01-01',
      testType: 'CHEM',
      selectedSources: [sharedSource1, sharedSource2]
    }, 'UnitTest');
    assert.equal(chemRes.success, true);
    assert.equal(chemRes.dispatchedCount, 2);
    assert.ok(chemRes.samples[0].sampleId.startsWith('CHEM-20270101-'));
    assert.ok(chemRes.samples[1].sampleId.startsWith('CHEM-20270101-'));
    assert.equal(chemRes.samples[0].dispatchSrNo, 1);
    assert.equal(chemRes.samples[1].dispatchSrNo, 2);

    // Duplicate CHEMICAL on same date MUST be blocked
    const chemDup = serverDispatchWaterSamples({
      dispatchDate: '2027-01-01',
      testType: 'CHEM',
      selectedSources: [sharedSource1]
    }, 'UnitTest');
    assert.equal(chemDup.success, false);
    assert.equal(chemDup.skippedCount, 1);

    // Mode filtering isolates BIO vs CHEM strictly
    assert.equal(serverGetDispatchedSamples({ testType: 'BIO' }).length, 1);
    assert.equal(serverGetDispatchedSamples({ testType: 'CHEM' }).length, 2);

    // Individual result update for first Chemical sample ONLY
    const chemId1 = chemRes.samples[0].sampleId;
    const chemId2 = chemRes.samples[1].sampleId;
    const upd1 = serverUpdateLabResults({
      sampleIds: [chemId1],
      individualResults: { [chemId1]: 'पिण्यास अयोग्य (श्रेणी C)' },
      reportReceivedDate: '2027-01-05',
      labRefNo: 'DPHL/CHEM/101',
      chemicalData: { ph: 6.1, tds: 2150, fluoride: 1.8 },
      reportCopy: { reportFileName: 'c1.pdf', reportFileUrl: 'https://drive.google.com/file/d/c1/view' }
    }, 'UnitTest');
    assert.equal(upd1.success, true);

    // Second Chemical sample remains unaffected (Pending) until updated individually
    const chem2State = serverGetDispatchedSamples({ testType: 'CHEM' }).find(s => s.sampleId === chemId2);
    assert.equal(chem2State.result, 'अहवाल अप्राप्त');

    // Supabase DB mapper round-trips testType & chemicalData with zero schema changes
    const chem1State = serverGetDispatchedSamples({ testType: 'CHEM' }).find(s => s.sampleId === chemId1);
    const dbRow = mapSampleDispatchToDb(chem1State);
    const back = mapDbToSampleDispatch(dbRow);
    assert.equal(back.testType, 'CHEM');
    assert.equal(back.result, 'पिण्यास अयोग्य (श्रेणी C)');
    assert.equal(back.chemicalData.ph, 6.1);
    assert.equal(back.chemicalData.fluoride, 1.8);
  } finally {
    nwbdcpSampleDispatches.length = 0;
    nwbdcpSampleDispatches.push(...backup);
  }
});
