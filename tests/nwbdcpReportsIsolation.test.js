import test from 'node:test';
import assert from 'node:assert/strict';
import '../static-helpers.js';
import {
  nwbdcpSampleDispatches,
  generateNwbdcpReports,
  SAMPLE_STATUSES
} from '../services/nwbdcpStore.js';

const StaticClientHelpers = globalThis.StaticClientHelpers;

test('generateNwbdcpReports strictly isolates BIO, CHEM, and BP samples', () => {
  const original = [...nwbdcpSampleDispatches];
  try {
    nwbdcpSampleDispatches.length = 0;
    nwbdcpSampleDispatches.push(
      {
        sampleId: 'WS-20261201-0001',
        testType: 'BIO',
        dispatchSrNo: 1,
        dispatchDate: '2026-12-01',
        subcenter: 'भादा',
        village: 'भादा',
        sourceName: 'हातपंप १',
        sourceType: 'हातपंप',
        result: SAMPLE_STATUSES.SUITABLE,
        status: SAMPLE_STATUSES.SUITABLE
      },
      {
        sampleId: 'CHEM-20261201-0001',
        testType: 'CHEM',
        dispatchSrNo: 1,
        dispatchDate: '2026-12-01',
        subcenter: 'भादा',
        village: 'भादा',
        sourceName: 'हातपंप १',
        sourceType: 'हातपंप',
        result: SAMPLE_STATUSES.UNSUITABLE,
        status: SAMPLE_STATUSES.UNSUITABLE
      },
      {
        sampleId: 'BP-20261201-0001',
        testType: 'BP',
        dispatchSrNo: 1,
        dispatchDate: '2026-12-01',
        subcenter: 'भादा',
        village: 'भादा',
        sourceName: 'TCL Batch A',
        sourceType: 'Bleaching Powder',
        result: 'योग्य',
        status: 'योग्य'
      }
    );

    const chemReport = generateNwbdcpReports('REGISTER', { testType: 'CHEM' });
    assert.equal(chemReport.testType, 'CHEM');
    assert.equal(chemReport.summary.totalSent, 1);
    assert.deepEqual(chemReport.samplesList.map(s => s.sampleId), ['CHEM-20261201-0001']);
    assert.equal(chemReport.dateGroups[0].batchCode, 'CHEM-20261201');

    const bioReport = generateNwbdcpReports('REGISTER', { testType: 'BIO' });
    assert.equal(bioReport.testType, 'BIO');
    assert.equal(bioReport.summary.totalSent, 1);
    assert.deepEqual(bioReport.samplesList.map(s => s.sampleId), ['WS-20261201-0001']);
    assert.equal(bioReport.dateGroups[0].batchCode, 'B-20261201');

    const bpReport = generateNwbdcpReports('REGISTER', { testType: 'BP' });
    assert.equal(bpReport.testType, 'BP');
    assert.equal(bpReport.summary.totalSent, 1);
    assert.deepEqual(bpReport.samplesList.map(s => s.sampleId), ['BP-20261201-0001']);
    assert.equal(bpReport.dateGroups[0].batchCode, 'BP-20261201');
  } finally {
    nwbdcpSampleDispatches.length = 0;
    nwbdcpSampleDispatches.push(...original);
  }
});

test('StaticClientHelpers.generateNwbdcpReports isolates samples and retests by testType', () => {
  const sampleDispatches = [
    { sampleId: 'WS-20261202-0001', testType: 'BIO', dispatchDate: '2026-12-02', subcenter: 'भादा', village: 'भादा', result: 'पिण्यास योग्य' },
    { sampleId: 'CHEM-20261202-0001', testType: 'CHEM', dispatchDate: '2026-12-02', subcenter: 'भादा', village: 'भादा', result: 'पिण्यास अयोग्य' },
    { sampleId: 'BP-20261202-0001', testType: 'BP', dispatchDate: '2026-12-02', subcenter: 'भादा', village: 'भादा', result: 'योग्य' }
  ];
  const retests = [
    { retestId: 'RT-1', originalSampleId: 'WS-20261202-0001', retestStatus: 'प्रलंबित' },
    { retestId: 'RT-2', originalSampleId: 'CHEM-20261202-0001', retestStatus: 'प्रलंबित' }
  ];

  const chemReport = StaticClientHelpers.generateNwbdcpReports({ sampleDispatches, waterSources: [], retests }, 'REGISTER', { testType: 'CHEM' });
  assert.equal(chemReport.testType, 'CHEM');
  assert.deepEqual(chemReport.samples.map(s => s.sampleId), ['CHEM-20261202-0001']);
  assert.equal(chemReport.dateGroups[0].batchCode, 'CHEM-20261202');
  assert.equal(chemReport.summary.retestPending, 1);

  const bioReport = StaticClientHelpers.generateNwbdcpReports({ sampleDispatches, waterSources: [], retests }, 'REGISTER', { testType: 'BIO' });
  assert.equal(bioReport.testType, 'BIO');
  assert.deepEqual(bioReport.samples.map(s => s.sampleId), ['WS-20261202-0001']);
  assert.equal(bioReport.dateGroups[0].batchCode, 'B-20261202');
  assert.equal(bioReport.summary.retestPending, 1);
});
