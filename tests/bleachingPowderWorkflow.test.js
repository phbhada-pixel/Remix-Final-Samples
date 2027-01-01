import test from 'node:test';
import assert from 'node:assert/strict';

import {
  nwbdcpSampleDispatches,
  getSampleTestType,
  normalizeSampleTestType,
  dispatchBleachingPowderSamples,
  updateBleachingPowderResult,
  getDispatchedSamples
} from '../services/nwbdcpStore.js';
import {
  mapSampleDispatchToDb,
  mapDbToSampleDispatch
} from '../services/supabaseStore.js';

test('Bleaching Powder (BP) workflow: validation, IDs, duplicates, result update, 3-way isolation, and Supabase round-trip', () => {
  const beforeLen = nwbdcpSampleDispatches.length;
  const testDate = '2027-01-15';
  const testBatch = `TEST-BP-${Date.now()}`;

  try {
    assert.equal(normalizeSampleTestType('BP'), 'BP');
    assert.equal(normalizeSampleTestType('bleaching'), 'BP');
    assert.equal(getSampleTestType('BP-20270115-0001'), 'BP');
    assert.equal(getSampleTestType('CHEM-20270115-0001'), 'CHEM');
    assert.equal(getSampleTestType('NWBDCP-20270115-0001'), 'BIO');

    // Validation: sent date before collection date
    const badSent = dispatchBleachingPowderSamples({
      subcenter: 'भादा',
      gramPanchayat: 'भादा',
      collectionDate: '2027-01-16',
      dispatchDate: '2027-01-15',
      companyName: 'Grasim',
      brandName: 'Shakti',
      batchNo: testBatch
    }, 'Tester');
    assert.equal(badSent.success, false);

    // Validation: EXP before MFD
    const badExp = dispatchBleachingPowderSamples({
      subcenter: 'भादा',
      gramPanchayat: 'भादा',
      collectionDate: '2027-01-10',
      dispatchDate: testDate,
      companyName: 'Grasim',
      brandName: 'Shakti',
      batchNo: testBatch,
      mfdDate: '2027-06-01',
      expDate: '2027-01-01'
    }, 'Tester');
    assert.equal(badExp.success, false);

    // Valid dispatch
    const ok = dispatchBleachingPowderSamples({
      subcenter: 'भादा',
      gramPanchayat: 'भादा',
      collectionDate: '2027-01-14',
      dispatchDate: testDate,
      companyName: 'Grasim Industries',
      brandName: 'Shakti TCL',
      batchNo: testBatch,
      mfdDate: '2026-10-01',
      expDate: '2027-09-30',
      remarks: 'Sealed bag'
    }, 'Tester');
    assert.equal(ok.success, true);
    assert.equal(ok.samples.length, 1);
    const bpSample = ok.samples[0];
    assert.match(bpSample.sampleId, /^BP-20270115-\d{4}$/);
    assert.equal(bpSample.testType, 'BP');
    assert.equal(bpSample.gramPanchayat, 'भादा');
    assert.equal(bpSample.bleachingData.companyName, 'Grasim Industries');
    assert.equal(bpSample.bleachingData.batchNo, testBatch);

    // Duplicate prevention on same subcenter + GP + batchNo + sent date
    const dup = dispatchBleachingPowderSamples({
      subcenter: 'भादा',
      gramPanchayat: 'भादा',
      collectionDate: '2027-01-14',
      dispatchDate: testDate,
      companyName: 'Grasim Industries',
      brandName: 'Shakti TCL',
      batchNo: testBatch
    }, 'Tester');
    assert.equal(dup.success, false);
    assert.equal(dup.skippedCount, 1);

    // 3-way isolation check
    assert.equal(getDispatchedSamples({ testType: 'BP' }).some(s => s.sampleId === bpSample.sampleId), true);
    assert.equal(getDispatchedSamples({ testType: 'BIO' }).some(s => s.sampleId === bpSample.sampleId), false);
    assert.equal(getDispatchedSamples({ testType: 'CHEM' }).some(s => s.sampleId === bpSample.sampleId), false);

    // Invalid chlorine % rejected
    const badPct = updateBleachingPowderResult({
      sampleId: bpSample.sampleId,
      reportReceivedDate: '2027-01-20',
      chlorinePercent: 120,
      result: 'योग्य'
    }, 'Tester');
    assert.equal(badPct.success, false);

    // Invalid result label rejected
    const badRes = updateBleachingPowderResult({
      sampleId: bpSample.sampleId,
      reportReceivedDate: '2027-01-20',
      chlorinePercent: 32.5,
      result: 'पिण्यास योग्य'
    }, 'Tester');
    assert.equal(badRes.success, false);

    // Valid result update (no mandatory report file needed)
    const resOk = updateBleachingPowderResult({
      sampleId: bpSample.sampleId,
      reportReceivedDate: '2027-01-20',
      chlorinePercent: 32.45,
      result: 'योग्य',
      labRefNo: 'DPHL/BP/2027/09',
      labRemarks: 'Standard IS 1065 pass'
    }, 'Tester');
    assert.equal(resOk.success, true);
    assert.equal(resOk.sample.result, 'योग्य');
    assert.equal(resOk.sample.bleachingData.chlorinePercent, 32.45);
    assert.equal(resOk.sample.status, 'अहवाल प्राप्त');

    // Lossless Supabase DB mapper round-trip
    const dbRow = mapSampleDispatchToDb(resOk.sample);
    const roundTripped = mapDbToSampleDispatch(dbRow);
    assert.equal(roundTripped.testType, 'BP');
    assert.equal(roundTripped.sampleId, bpSample.sampleId);
    assert.equal(roundTripped.gramPanchayat, 'भादा');
    assert.equal(roundTripped.bleachingData.companyName, 'Grasim Industries');
    assert.equal(roundTripped.bleachingData.brandName, 'Shakti TCL');
    assert.equal(roundTripped.bleachingData.batchNo, testBatch);
    assert.equal(roundTripped.bleachingData.mfdDate, '2026-10-01');
    assert.equal(roundTripped.bleachingData.expDate, '2027-09-30');
    assert.equal(roundTripped.bleachingData.chlorinePercent, 32.45);
    assert.equal(roundTripped.result, 'योग्य');
  } finally {
    nwbdcpSampleDispatches.splice(beforeLen);
  }
});

test('GitHub Pages StaticClientHelpers hydrates Bleaching Powder Batch No, MFD, EXP from Supabase rows and supports static save/result', async () => {
  await import('../static-helpers.js');
  const H = globalThis.StaticClientHelpers;

  const state = { sampleDispatches: [] };
  const dispatched = H.dispatchBleachingPowderSamples(state, {
    subcenter: 'भादा',
    gramPanchayat: 'भादा',
    collectionDate: '2027-01-10',
    dispatchDate: '2027-01-12',
    companyName: 'Grasim',
    brandName: 'Shakti TCL',
    batchNo: 'GH-BP-42',
    mfdDate: '2026-09-01',
    expDate: '2027-08-31'
  }, 'Web User');
  assert.equal(dispatched.success, true);
  assert.equal(state.sampleDispatches.length, 1);
  const sample = state.sampleDispatches[0];
  assert.equal(sample.bleachingData.batchNo, 'GH-BP-42');
  assert.equal(sample.bleachingData.mfdDate, '2026-09-01');
  assert.equal(sample.bleachingData.expDate, '2027-08-31');

  const updated = H.updateBleachingPowderResult(state, {
    sampleId: sample.sampleId,
    reportReceivedDate: '2027-01-18',
    chlorinePercent: 31.5,
    result: 'योग्य',
    labRefNo: 'LAB-77'
  }, 'Web User');
  assert.equal(updated.success, true);

  // Simulate GitHub Pages hydrating a Supabase row with JSON-string history & partial newer entry
  const dbRow = H.mapSampleDispatchToDb(updated.sample);
  const partialHistoryRow = {
    ...dbRow,
    history: JSON.stringify([
      dbRow.history[0],
      { action: 'BP_RESULT', testType: 'BP', bleachingData: { chlorinePercent: 28.4, result: 'अयोग्य' } }
    ])
  };

  const hydratedStatic = H.mapDbToSampleDispatch(partialHistoryRow);
  assert.equal(hydratedStatic.testType, 'BP');
  assert.equal(hydratedStatic.bleachingData.batchNo, 'GH-BP-42');
  assert.equal(hydratedStatic.bleachingData.mfdDate, '2026-09-01');
  assert.equal(hydratedStatic.bleachingData.expDate, '2027-08-31');
  assert.equal(hydratedStatic.bleachingData.companyName, 'Grasim');
  assert.equal(hydratedStatic.bleachingData.brandName, 'Shakti TCL');
  assert.equal(hydratedStatic.bleachingData.chlorinePercent, 28.4);
  assert.equal(hydratedStatic.bleachingData.result, 'अयोग्य');

  const hydratedServer = mapDbToSampleDispatch(partialHistoryRow);
  assert.equal(hydratedServer.bleachingData.batchNo, 'GH-BP-42');
  assert.equal(hydratedServer.bleachingData.mfdDate, '2026-09-01');
  assert.equal(hydratedServer.bleachingData.expDate, '2027-08-31');
  assert.equal(hydratedServer.bleachingData.chlorinePercent, 28.4);

  // Fallback to source_code if history lacks batchNo
  const noHistoryRow = { ...dbRow, history: [] };
  assert.equal(H.mapDbToSampleDispatch(noHistoryRow).bleachingData.batchNo, 'GH-BP-42');
  assert.equal(mapDbToSampleDispatch(noHistoryRow).bleachingData.batchNo, 'GH-BP-42');
});

