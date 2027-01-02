import test from 'node:test';
import assert from 'node:assert/strict';
import '../static-helpers.js';
import {
  generateNwbdcpConsolidatedMonthlyReport,
  buildNwbdcpConsolidatedMonthlyExcelPayload,
  SAMPLE_STATUSES,
  CHEMICAL_RESULTS,
  BLEACHING_RESULTS
} from '../services/nwbdcpStore.js';

const StaticClientHelpers = globalThis.StaticClientHelpers;

const SAMPLE_FIXTURES = [
  // Pre-FY 2026-27 (March 2026) -> should be excluded from Jan-2027 Monthly and FY 2026-27 Progressive
  { sampleId: 'WS-20260325-0001', testType: 'BIO', dispatchDate: '2026-03-25', subcenter: 'भादा', result: SAMPLE_STATUSES.SUITABLE },

  // Earlier in FY 2026-27 (June & Dec 2026) -> Progressive ONLY for Jan-2027 (FY), excluded in CY 2027
  { sampleId: 'WS-20260615-0001', testType: 'BIO', dispatchDate: '2026-06-15', subcenter: 'भादा', result: SAMPLE_STATUSES.UNSUITABLE },
  { sampleId: 'CHEM-20261210-0001', testType: 'CHEM', dispatchDate: '2026-12-10', subcenter: 'आलमला', result: CHEMICAL_RESULTS.CAT_B },
  { sampleId: 'BP-20261212-0001', testType: 'BP', dispatchDate: '2026-12-12', subcenter: 'भादा', result: BLEACHING_RESULTS.FIT },

  // Target Month Jan-2027 -> Both Monthly & Progressive
  { sampleId: 'WS-20270105-0001', testType: 'BIO', dispatchDate: '2027-01-05', subcenter: 'भादा', result: SAMPLE_STATUSES.SUITABLE },
  { sampleId: 'WS-20270105-0002', testType: 'BIO', dispatchDate: '2027-01-05', subcenter: 'आलमला', result: SAMPLE_STATUSES.AWAITED },
  { sampleId: 'CHEM-20270112-0001', testType: 'CHEM', dispatchDate: '2027-01-12', subcenter: 'भादा', result: CHEMICAL_RESULTS.CAT_A },
  { sampleId: 'CHEM-20270112-0002', testType: 'CHEM', dispatchDate: '2027-01-12', subcenter: 'आलमला', result: CHEMICAL_RESULTS.CAT_C },
  { sampleId: 'BP-20270118-0001', testType: 'BP', dispatchDate: '2027-01-18', subcenter: 'भादा', result: BLEACHING_RESULTS.UNFIT },
  { sampleId: 'BP-20270118-0002', testType: 'BP', dispatchDate: '2027-01-18', subcenter: 'उंबरे', result: BLEACHING_RESULTS.FIT },
  { sampleId: 'BP-20270118-0003', testType: 'BP', dispatchDate: '2027-01-18', subcenter: 'उंबरे', result: SAMPLE_STATUSES.AWAITED },

  // Future month Feb-2027 -> excluded from Jan-2027 Monthly and Progressive
  { sampleId: 'WS-20270202-0001', testType: 'BIO', dispatchDate: '2027-02-02', subcenter: 'भादा', result: SAMPLE_STATUSES.SUITABLE }
];

const MASTER_SUBCENTERS = [{ name: 'भादा' }, { name: 'आलमला' }, { name: 'उंबरे' }];

test('generateNwbdcpConsolidatedMonthlyReport computes Jan-2027 Monthly & FY 2026-27 Progressive across BIO, CHEM, BP', () => {
  const rep = generateNwbdcpConsolidatedMonthlyReport({
    month: '2027-01',
    progressiveMode: 'FY',
    samples: SAMPLE_FIXTURES,
    subcenters: MASTER_SUBCENTERS
  });

  assert.equal(rep.month, '2027-01');
  assert.equal(rep.monthCode, 'Jan-2027');
  assert.equal(rep.monthlyRange.start, '2027-01-01');
  assert.equal(rep.monthlyRange.end, '2027-01-31');
  assert.equal(rep.progressiveRange.start, '2026-04-01');
  assert.equal(rep.progressiveRange.end, '2027-01-31');

  // BIO: Monthly = 2 sent (1 fit, 0 unfit, 1 pending); FY Prog = 3 sent (1 fit, 1 unfit, 1 pending)
  assert.equal(rep.totals.BIO.monthly.sent, 2);
  assert.equal(rep.totals.BIO.monthly.fit, 1);
  assert.equal(rep.totals.BIO.monthly.unfit, 0);
  assert.equal(rep.totals.BIO.monthly.pending, 1);
  assert.equal(rep.totals.BIO.progressive.sent, 3);
  assert.equal(rep.totals.BIO.progressive.fit, 1);
  assert.equal(rep.totals.BIO.progressive.unfit, 1);
  assert.equal(rep.totals.BIO.progressive.pending, 1);

  // CHEM: Monthly = 2 sent (1 fit Cat A, 1 unfit Cat C, 0 pending); FY Prog = 3 sent (2 fit Cat A+B, 1 unfit, 0 pending)
  assert.equal(rep.totals.CHEM.monthly.sent, 2);
  assert.equal(rep.totals.CHEM.monthly.fit, 1);
  assert.equal(rep.totals.CHEM.monthly.unfit, 1);
  assert.equal(rep.totals.CHEM.monthly.pending, 0);
  assert.equal(rep.totals.CHEM.progressive.sent, 3);
  assert.equal(rep.totals.CHEM.progressive.fit, 2);
  assert.equal(rep.totals.CHEM.progressive.unfit, 1);

  // BP: Monthly = 3 sent (1 fit, 1 unfit, 1 pending); FY Prog = 4 sent (2 fit, 1 unfit, 1 pending)
  assert.equal(rep.totals.BP.monthly.sent, 3);
  assert.equal(rep.totals.BP.monthly.fit, 1);
  assert.equal(rep.totals.BP.monthly.unfit, 1);
  assert.equal(rep.totals.BP.monthly.pending, 1);
  assert.equal(rep.totals.BP.progressive.sent, 4);
  assert.equal(rep.totals.BP.progressive.fit, 2);
  assert.equal(rep.totals.BP.progressive.unfit, 1);
  assert.equal(rep.totals.BP.progressive.pending, 1);

  // Grand Total (ALL)
  assert.equal(rep.totals.ALL.monthly.sent, 7);
  assert.equal(rep.totals.ALL.monthly.fit, 3);
  assert.equal(rep.totals.ALL.monthly.unfit, 2);
  assert.equal(rep.totals.ALL.monthly.pending, 2);
  assert.equal(rep.totals.ALL.progressive.sent, 10);
  assert.equal(rep.totals.ALL.progressive.fit, 5);
  assert.equal(rep.totals.ALL.progressive.unfit, 3);
  assert.equal(rep.totals.ALL.progressive.pending, 2);

  // Subcenter breakdown reconciliation
  assert.equal(rep.subcenterRows.length, 3);
  const sumMonthlySent = rep.subcenterRows.reduce((acc, r) => acc + r.ALL.monthly.sent, 0);
  const sumProgSent = rep.subcenterRows.reduce((acc, r) => acc + r.ALL.progressive.sent, 0);
  assert.equal(sumMonthlySent, rep.totals.ALL.monthly.sent);
  assert.equal(sumProgSent, rep.totals.ALL.progressive.sent);
});

test('generateNwbdcpConsolidatedMonthlyReport supports CY progressive mode & subcenter filtering', () => {
  const cyRep = generateNwbdcpConsolidatedMonthlyReport({
    month: '2027-01',
    progressiveMode: 'CY',
    subcenter: 'भादा',
    samples: SAMPLE_FIXTURES,
    subcenters: MASTER_SUBCENTERS
  });

  assert.equal(cyRep.progressiveRange.start, '2027-01-01');
  assert.equal(cyRep.progressiveRange.end, '2027-01-31');
  assert.equal(cyRep.subcenterRows.length, 1);
  assert.equal(cyRep.subcenterRows[0].subcenter, 'भादा');
  // In Jan-2027 for भादा: BIO 1 fit, CHEM 1 fit, BP 1 unfit => total 3
  assert.equal(cyRep.totals.ALL.monthly.sent, 3);
  assert.equal(cyRep.totals.ALL.progressive.sent, 3);
  assert.equal(cyRep.totals.ALL.progressive.fit, 2);
  assert.equal(cyRep.totals.ALL.progressive.unfit, 1);
});

test('StaticClientHelpers matches server consolidated monthly report and Excel export payload', () => {
  const serverRep = generateNwbdcpConsolidatedMonthlyReport({
    month: '2027-01',
    progressiveMode: 'FY',
    samples: SAMPLE_FIXTURES,
    subcenters: MASTER_SUBCENTERS
  });
  const staticRep = StaticClientHelpers.generateNwbdcpConsolidatedMonthlyReport(
    { sampleDispatches: SAMPLE_FIXTURES, subcenters: MASTER_SUBCENTERS },
    { month: '2027-01', progressiveMode: 'FY' }
  );

  assert.deepEqual(Array.from(staticRep.programRows), serverRep.programRows);
  assert.deepEqual(staticRep.totals, serverRep.totals);
  assert.deepEqual(Array.from(staticRep.subcenterRows), serverRep.subcenterRows);

  const serverExcel = buildNwbdcpConsolidatedMonthlyExcelPayload(serverRep);
  const staticExcel = StaticClientHelpers.buildStaticExportPayload(
    '/api/export/nwbdcp-consolidated-monthly.xlsx?month=2027-01&progressiveMode=FY',
    { sampleDispatches: SAMPLE_FIXTURES, subcenters: MASTER_SUBCENTERS }
  );

  assert.equal(staticExcel.filename, serverExcel.filename);
  assert.equal(staticExcel.headers.length, serverExcel.headers.length);
  assert.equal(staticExcel.rows.length, serverExcel.rows.length);
  assert.deepEqual(Array.from(staticExcel.rows[staticExcel.rows.length - 1]), serverExcel.rows[serverExcel.rows.length - 1]);
});
