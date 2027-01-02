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

test('Bleaching Powder (BP) multi-Gram Panchayat ordered group dispatch, incremental sequence, Supabase dispatchSrNo, and StaticClientHelpers export parity', async () => {
  const beforeLen = nwbdcpSampleDispatches.length;
  const testDate = '2027-02-10';
  const commonBatch = `GRP-BP-${Date.now()}`;

  try {
    // Dispatch 3 Gram Panchayats across different subcenters in explicit custom selection order
    const res1 = dispatchBleachingPowderSamples({
      collectionDate: '2027-02-09',
      dispatchDate: testDate,
      companyName: 'GACL',
      brandName: 'Shakti TCL',
      batchNo: commonBatch,
      mfdDate: '2026-11-01',
      expDate: '2027-10-31',
      labName: 'जिल्हा सार्वजनिक आरोग्य प्रयोगशाळा, लातूर',
      samples: [
        { subcenter: 'कोरंगळा', gramPanchayat: 'कोरंगळा' },
        { subcenter: 'भादा', gramPanchayat: 'भादा' },
        { subcenter: 'आलमला', gramPanchayat: 'आलमला', batchNo: `${commonBatch}-OVR` }
      ]
    }, 'Tester');

    assert.equal(res1.success, true);
    assert.equal(res1.dispatchedCount, 3);
    assert.equal(res1.samples.length, 3);
    assert.deepEqual(res1.samples.map(s => s.gramPanchayat), ['कोरंगळा', 'भादा', 'आलमला']);
    assert.deepEqual(res1.samples.map(s => s.dispatchSrNo), [1, 2, 3]);
    assert.deepEqual(res1.samples.map(s => s.sampleId), [
      'BP-20270210-0001',
      'BP-20270210-0002',
      'BP-20270210-0003'
    ]);
    assert.equal(res1.samples[0].bleachingData.batchNo, commonBatch);
    assert.equal(res1.samples[2].bleachingData.batchNo, `${commonBatch}-OVR`);
    assert.equal(res1.samples[1].history[0].dispatchSrNo, 2);
    // Critical: distinct GPs sharing same batchNo must produce distinct sourceIds for Supabase (source_id, dispatch_date) unique constraint
    assert.equal(new Set(res1.samples.map(s => s.sourceId)).size, 3);

    // Incremental dispatch on the same date: 1 duplicate skipped, 1 new GP appended as #4, plus same GP with different batch as #5
    const res2 = dispatchBleachingPowderSamples({
      collectionDate: '2027-02-09',
      dispatchDate: testDate,
      companyName: 'GACL',
      brandName: 'Shakti TCL',
      batchNo: commonBatch,
      samples: [
        { subcenter: 'भादा', gramPanchayat: 'भादा' }, // duplicate
        { subcenter: 'बोरगाव', gramPanchayat: 'बोरगाव' }, // new -> #4
        { subcenter: 'भादा', gramPanchayat: 'भादा', batchNo: `${commonBatch}-B2` } // different batch -> #5
      ]
    }, 'Tester');

    assert.equal(res2.success, true);
    assert.equal(res2.dispatchedCount, 2);
    assert.equal(res2.skippedCount, 1);
    assert.deepEqual(res2.samples.map(s => s.dispatchSrNo), [4, 5]);
    assert.deepEqual(res2.samples.map(s => s.sampleId), ['BP-20270210-0004', 'BP-20270210-0005']);

    // Verify getDispatchedSamples({ testType: 'BP' }) returns exact selection order #1..#5
    const bpList = getDispatchedSamples({ testType: 'BP' }).filter(s => s.dispatchDate === testDate);
    assert.deepEqual(bpList.map(s => s.dispatchSrNo), [1, 2, 3, 4, 5]);
    assert.deepEqual(bpList.map(s => s.gramPanchayat), ['कोरंगळा', 'भादा', 'आलमला', 'बोरगाव', 'भादा']);

    // Verify Supabase round-trip preserves custom dispatchSrNo via history[0]
    const dbRow = mapSampleDispatchToDb(res1.samples[1]);
    const hydrated = mapDbToSampleDispatch(dbRow);
    assert.equal(hydrated.dispatchSrNo, 2);
    assert.equal(hydrated.gramPanchayat, 'भादा');

    // Verify StaticClientHelpers parity for multi-GP ordered dispatch & XLSX export payload
    await import('../static-helpers.js');
    const H = globalThis.StaticClientHelpers;
    const state = { sampleDispatches: [] };
    const stRes = H.dispatchBleachingPowderSamples(state, {
      collectionDate: '2027-02-09',
      dispatchDate: testDate,
      companyName: 'Grasim',
      brandName: 'Shakti',
      batchNo: 'ST-01',
      samples: [
        { subcenter: 'शिवली', gramPanchayat: 'शिवली' },
        { subcenter: 'लखनगाव', gramPanchayat: 'लखनगाव', batchNo: 'ST-02' },
        { subcenter: 'भेटा', gramPanchayat: 'भेटा' }
      ]
    }, 'Web User');
    assert.equal(stRes.success, true);
    assert.equal(stRes.dispatchedCount, 3);
    assert.deepEqual(Array.from(stRes.samples, s => s.dispatchSrNo), [1, 2, 3]);
    assert.deepEqual(Array.from(stRes.samples, s => s.gramPanchayat), ['शिवली', 'लखनगाव', 'भेटा']);
    assert.equal(stRes.samples[1].bleachingData.batchNo, 'ST-02');
    assert.equal(H.mapDbToSampleDispatch(H.mapSampleDispatchToDb(stRes.samples[2])).dispatchSrNo, 3);

    const exportPayload = H.buildStaticExportPayload('/api/export/nwbdcp-samples.xlsx?testType=BP', state);
    assert.ok(exportPayload);
    assert.equal(exportPayload.sheetName, 'Bleaching_Powder_Register');
    assert.deepEqual(Array.from(exportPayload.rows, r => r[1]), [1, 2, 3]);
    assert.deepEqual(Array.from(exportPayload.rows, r => r[4]), ['शिवली', 'लखनगाव', 'भेटा']);
    assert.equal(exportPayload.rows[0][0], 'BP-20270210');
  } finally {
    nwbdcpSampleDispatches.splice(beforeLen);
  }
});

test('Bleaching Powder (BP) supports per-GP Company Name and Brand Name (even with blank top defaults) and same Batch No across multiple GPs', async () => {
  const beforeLen = nwbdcpSampleDispatches.length;
  const testDate = '2027-04-12';
  const sharedBatch = `SHARED-BATCH-${Date.now()}`;

  try {
    // 1) Top companyName/brandName blank; each GP provides its own Company Name and Brand Name, while 2 GPs share the exact same Batch No
    const res = dispatchBleachingPowderSamples({
      collectionDate: '2027-04-11',
      dispatchDate: testDate,
      companyName: '',
      brandName: '',
      batchNo: '',
      samples: [
        { subcenter: 'भादा', gramPanchayat: 'भादा', companyName: 'Grasim', brandName: 'Shakti', batchNo: sharedBatch },
        { subcenter: 'आलमला', gramPanchayat: 'आलमला', companyName: 'Grasim', brandName: 'Shakti', batchNo: sharedBatch },
        { subcenter: 'कोरंगळा', gramPanchayat: 'कोरंगळा', companyName: 'GACL', brandName: 'ChloroPlus', batchNo: `${sharedBatch}-ALT` }
      ]
    }, 'Tester');

    assert.equal(res.success, true);
    assert.equal(res.dispatchedCount, 3);
    assert.deepEqual(res.samples.map(s => s.bleachingData.companyName), ['Grasim', 'Grasim', 'GACL']);
    assert.deepEqual(res.samples.map(s => s.bleachingData.brandName), ['Shakti', 'Shakti', 'ChloroPlus']);
    assert.deepEqual(res.samples.map(s => s.bleachingData.batchNo), [sharedBatch, sharedBatch, `${sharedBatch}-ALT`]);
    assert.equal(new Set(res.samples.map(s => s.sourceId)).size, 3);
    assert.deepEqual(res.samples.map(s => s.dispatchSrNo), [1, 2, 3]);

    // Missing brandName for one GP must fail clearly
    const missingBrand = dispatchBleachingPowderSamples({
      collectionDate: '2027-04-11',
      dispatchDate: testDate,
      samples: [
        { subcenter: 'बोरगाव', gramPanchayat: 'बोरगाव', companyName: 'GACL', brandName: '', batchNo: sharedBatch }
      ]
    }, 'Tester');
    assert.equal(missingBrand.success, false);

    // StaticClientHelpers parity for per-GP company/brand & same batchNo across multiple GPs
    await import('../static-helpers.js');
    const H = globalThis.StaticClientHelpers;
    const state = { sampleDispatches: [] };
    const stRes = H.dispatchBleachingPowderSamples(state, {
      collectionDate: '2027-04-11',
      dispatchDate: testDate,
      companyName: 'DefaultCo',
      brandName: 'DefaultBrand',
      batchNo: sharedBatch,
      samples: [
        { subcenter: 'भादा', gramPanchayat: 'भादा' },
        { subcenter: 'आलमला', gramPanchayat: 'आलमला', companyName: 'CustomCo', brandName: 'CustomBrand' }
      ]
    }, 'Web User');
    assert.equal(stRes.success, true);
    assert.equal(stRes.samples[0].bleachingData.companyName, 'DefaultCo');
    assert.equal(stRes.samples[0].bleachingData.brandName, 'DefaultBrand');
    assert.equal(stRes.samples[1].bleachingData.companyName, 'CustomCo');
    assert.equal(stRes.samples[1].bleachingData.brandName, 'CustomBrand');
    assert.equal(stRes.samples[0].bleachingData.batchNo, sharedBatch);
    assert.equal(stRes.samples[1].bleachingData.batchNo, sharedBatch);
    assert.notEqual(stRes.samples[0].sourceId, stRes.samples[1].sourceId);
  } finally {
    nwbdcpSampleDispatches.splice(beforeLen);
  }
});



