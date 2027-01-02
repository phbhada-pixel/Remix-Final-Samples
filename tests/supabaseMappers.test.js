import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  isSupabaseConfigured,
  assertSupabaseConfigured,
  classifySupabaseKey,
  isSchemaMissingError,
  mapBsRowToDb,
  mapDbToBsRow,
  mapVillageDetailToDb,
  mapDbToVillageDetail,
  mapSubcenterToDb,
  mapDbToSubcenter,
  mapVillageMasterToDb,
  mapDbToVillageMaster,
  mapEmployeeToDb,
  mapDbToEmployee,
  mapMonthToDb,
  mapDbToMonth,
  mapDengueToDb,
  mapDbToDengue,
  mapWaterSourceToDb,
  mapDbToWaterSource,
  mapSampleDispatchToDb,
  mapDbToSampleDispatch,
  mapRetestToDb,
  mapDbToRetest,
  mapAuditLogToDb,
  mapDbToAuditLog
} from '../services/supabaseStore.js';

test('unconfigured Supabase throws 503 SUPABASE_NOT_CONFIGURED', () => {
  const prevUrl = process.env.SUPABASE_URL;
  const prevKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  delete process.env.SUPABASE_URL;
  delete process.env.SUPABASE_SERVICE_ROLE_KEY;

  try {
    assert.equal(isSupabaseConfigured(), false);
    assert.throws(
      () => assertSupabaseConfigured(),
      (err) => err.code === 'SUPABASE_NOT_CONFIGURED' && err.statusCode === 503
    );
  } finally {
    if (prevUrl !== undefined) process.env.SUPABASE_URL = prevUrl;
    if (prevKey !== undefined) process.env.SUPABASE_SERVICE_ROLE_KEY = prevKey;
  }
});

test('classifySupabaseKey detects key types and assertSupabaseConfigured accepts valid url+key', () => {
  assert.equal(classifySupabaseKey(''), 'missing');
  assert.equal(classifySupabaseKey('sb_publishable_abc123'), 'publishable');
  assert.equal(classifySupabaseKey('sb_secret_abc123'), 'secret');
  assert.equal(classifySupabaseKey('eyJhbGciOiJIUzI1NiJ9.foo.bar'), 'jwt');
  assert.equal(isSchemaMissingError({ code: 'PGRST205', message: "Could not find the table 'public.month_master' in the schema cache" }), true);
  assert.equal(isSchemaMissingError({ code: '42P01', message: 'relation "public.month_master" does not exist' }), true);
  assert.equal(isSchemaMissingError({ code: '23505', message: 'duplicate key value' }), false);

  const prevUrl = process.env.SUPABASE_URL;
  const prevKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  process.env.SUPABASE_URL = 'https://example.supabase.co';
  process.env.SUPABASE_SERVICE_ROLE_KEY = 'sb_publishable_public_key_example';
  try {
    const client = assertSupabaseConfigured();
    assert.ok(client, 'Supabase client should initialize with configured key');
  } finally {
    if (prevUrl !== undefined) process.env.SUPABASE_URL = prevUrl;
    else delete process.env.SUPABASE_URL;
    if (prevKey !== undefined) process.env.SUPABASE_SERVICE_ROLE_KEY = prevKey;
    else delete process.env.SUPABASE_SERVICE_ROLE_KEY;
  }
});

test('all records in data/db.json and data/nwbdcp_db.json round-trip losslessly through Supabase mappers', () => {
  const db = JSON.parse(fs.readFileSync('data/db.json', 'utf8'));
  const nw = JSON.parse(fs.readFileSync('data/nwbdcp_db.json', 'utf8'));

  // bs_data_entry
  const bsSeen = new Set();
  for (const row of db.bsDataEntry) {
    const mapped = mapBsRowToDb(row);
    assert.ok(mapped.id, 'bs_data_entry id required');
    assert.ok(!bsSeen.has(mapped.id), `duplicate bs_data_entry id: ${mapped.id}`);
    bsSeen.add(mapped.id);
    const back = mapDbToBsRow(mapped);
    assert.equal(back[0], row[0]);
    assert.equal(back[2], row[2]);
    assert.equal(back[3], row[3]);
    assert.equal(back[9], parseInt(row[9], 10) || 0);
  }
  assert.equal(bsSeen.size, db.bsDataEntry.length);

  // village_details
  const vdSeen = new Set();
  for (const v of db.villageDetails) {
    const mapped = mapVillageDetailToDb(v);
    assert.ok(mapped.id, 'NVBDCP_VillageDetails id required');
    assert.ok(!vdSeen.has(mapped.id), `duplicate NVBDCP_VillageDetails id: ${mapped.id}`);
    vdSeen.add(mapped.id);
    const back = mapDbToVillageDetail(mapped);
    assert.equal(back[0], v[0]);
    assert.equal(back[3], v[3]);
    assert.equal(back[4], parseInt(v[4], 10) || 0);
  }
  assert.equal(vdSeen.size, db.villageDetails.length);

  // subcenter_master
  for (const sc of db.subcenterMaster) {
    const back = mapDbToSubcenter(mapSubcenterToDb(sc));
    assert.equal(back.id, sc.id);
    assert.equal(back.name, sc.name);
    assert.deepEqual(back.villages, sc.villages);
  }

  // villages_master
  for (const vil of db.villagesMaster) {
    const back = mapDbToVillageMaster(mapVillageMasterToDb(vil));
    assert.equal(back.id, vil.id);
    assert.equal(back.villageName, vil.villageName);
    assert.equal(back.subcenter, vil.subcenter);
  }

  // employee_master
  for (const emp of db.employeeMaster) {
    const back = mapDbToEmployee(mapEmployeeToDb(emp));
    assert.equal(back.id, emp.id);
    assert.equal(back.employeeName, emp.employeeName);
    assert.deepEqual(back.villageList, emp.villageList);
  }

  // month_master
  db.monthMaster.forEach((m, i) => {
    const mapped = mapMonthToDb(m, i);
    const back = mapDbToMonth(mapped);
    assert.equal(back.name, m.name);
    assert.equal(back.newOpd, parseInt(m.newOpd, 10) || 0);
    assert.equal(back.bloodSmears, parseInt(m.bloodSmears, 10) || 0);
  });

  // nwbdcp_water_sources
  for (const s of nw.waterSources) {
    const back = mapDbToWaterSource(mapWaterSourceToDb(s));
    assert.equal(back.id, s.id);
    assert.equal(back.sourceName, s.sourceName);
  }

  // nwbdcp_sample_dispatches
  for (const d of nw.sampleDispatches) {
    const back = mapDbToSampleDispatch(mapSampleDispatchToDb(d));
    assert.equal(back.sampleId, d.sampleId);
    assert.equal(back.sourceName, d.sourceName);
  }

  // nwbdcp_audit_logs
  for (const l of nw.auditLogs) {
    const back = mapDbToAuditLog(mapAuditLogToDb(l));
    assert.equal(back.id, l.id);
    assert.equal(back.details, l.details);
  }
});

test('dengue and retest mappers preserve full Marathi & clinical payloads', () => {
  const dengueSample = {
    id: 'DENGUE_20261222_001',
    patientName: 'उदाहरण रुग्ण',
    village: 'भादा',
    age: 34,
    sex: 'Male',
    dengueResult: 'Positive',
    clinicalFever: 3,
    extraField: 'preserved-in-jsonb'
  };
  const backD = mapDbToDengue(mapDengueToDb(dengueSample));
  assert.equal(backD.id, dengueSample.id);
  assert.equal(backD.patientName, dengueSample.patientName);
  assert.equal(backD.dengueResult, 'Positive');
  assert.equal(backD.extraField, 'preserved-in-jsonb');

  const retestSample = {
    retestId: 'NWBDCP-RETEST-20261222-001',
    originalSampleId: 'NWBDCP-20260930-0001',
    village: 'आलमला',
    retestResult: 'पिण्यास योग्य'
  };
  const backR = mapDbToRetest(mapRetestToDb(retestSample));
  assert.equal(backR.retestId, retestSample.retestId);
  assert.equal(backR.retestResult, 'पिण्यास योग्य');
});

test('village master gramPanchayat round-trips across Supabase mapper, static helper, export, and saveVillage', async () => {
  await import('../static-helpers.js');
  const H = globalThis.StaticClientHelpers;

  // Supabase mapper round-trip & trimming/aliases
  const dbMapped = mapVillageMasterToDb({
    id: 'VIL_GP_TEST',
    villageName: 'टेस्ट गाव',
    subcenter: 'भादा',
    gramPanchayat: '  भादा ग्रामपंचायत  ',
    population: 1200,
    houses: 240
  });
  assert.equal(dbMapped.gram_panchayat, 'भादा ग्रामपंचायत');
  const roundTrip = mapDbToVillageMaster(dbMapped);
  assert.equal(roundTrip.gramPanchayat, 'भादा ग्रामपंचायत');

  // StaticClientHelpers mapper parity
  const staticMapped = H.mapVillageMasterToDb({
    id: 'VIL_GP_TEST',
    villageName: 'टेस्ट गाव',
    upkendra: 'भादा',
    grampanchayat: 'कोरंगळा',
    population: 1000
  });
  assert.equal(staticMapped.gram_panchayat, 'कोरंगळा');

  // Static CSV export includes ग्रामपंचायत column
  const exp = H.buildStaticExportPayload('/api/export/villages.csv', {
    villages: [{
      id: 'VIL_GP_TEST',
      villageName: 'टेस्ट गाव',
      subcenter: 'भादा',
      gramPanchayat: 'भादा',
      population: 1200,
      houses: 240,
      annualSmearTarget: 120,
      ashaName: 'आशा १',
      assignedEmployees: ['कर्मचारी १']
    }]
  });
  assert.ok(exp.headers.includes('ग्रामपंचायत'));
  const gpIdx = exp.headers.indexOf('ग्रामपंचायत');
  assert.equal(exp.rows[0][gpIdx], 'भादा');

  // data/store saveVillage create, preserve when omitted, update, and clean up db.json
  const originalDbBytes = fs.readFileSync('data/db.json');
  const { saveVillage, deleteVillage } = await import('../data/store.js');
  const testId = 'VIL_GP_UNIT_TEST_999';
  try {
    const created = saveVillage({
      id: testId,
      villageName: 'युनिट चाचणी गाव',
      subcenter: 'भादा',
      gramPanchayat: '  भादा बु.  ',
      population: 500,
      houses: 100
    });
    assert.equal(created.success, true);
    assert.equal(created.village.gramPanchayat, 'भादा बु.');

    const preserved = saveVillage({
      id: testId,
      villageName: 'युनिट चाचणी गाव',
      subcenter: 'भादा',
      population: 550,
      houses: 110
    });
    assert.equal(preserved.success, true);
    assert.equal(preserved.village.gramPanchayat, 'भादा बु.');

    const updated = saveVillage({
      id: testId,
      villageName: 'युनिट चाचणी गाव',
      subcenter: 'भादा',
      gramPanchayat: 'आलमला',
      population: 550,
      houses: 110
    });
    assert.equal(updated.success, true);
    assert.equal(updated.village.gramPanchayat, 'आलमला');

    deleteVillage(testId);
  } finally {
    fs.writeFileSync('data/db.json', originalDbBytes);
  }
});

test('NWBDCP dispatchSrNo round-trips via Supabase mappers without unmigrated DB columns (server and static)', async () => {
  await import('../static-helpers.js');
  const H = globalThis.StaticClientHelpers;

  const sample = {
    sampleId: 'CHEM-20270210-0003',
    testType: 'CHEM',
    dispatchSrNo: 3,
    sourceId: 'SRC-CUSTOM-3',
    sourceName: 'टेस्ट स्त्रोत ३',
    dispatchDate: '2027-02-10',
    collectionDate: '2027-02-10',
    history: [{ action: 'DISPATCHED', testType: 'CHEM', date: '2027-02-10', by: 'Tester' }]
  };

  // Server mapper keeps DB schema clean (no dispatch_sr_no column) and restores dispatchSrNo from history
  const serverRow = mapSampleDispatchToDb(sample);
  assert.equal(Object.prototype.hasOwnProperty.call(serverRow, 'dispatch_sr_no'), false);
  const serverBack = mapDbToSampleDispatch(serverRow);
  assert.equal(serverBack.dispatchSrNo, 3);

  // Also test row where sampleId tail differs from custom dispatchSrNo (e.g. non-standard ID): history wins
  const customIdRow = mapSampleDispatchToDb({ ...sample, sampleId: 'CUSTOM-ID-99', dispatchSrNo: 2, history: [] });
  assert.equal(mapDbToSampleDispatch(customIdRow).dispatchSrNo, 2);

  // StaticClientHelpers parity
  const staticRow = H.mapSampleDispatchToDb(sample);
  assert.equal(Object.prototype.hasOwnProperty.call(staticRow, 'dispatch_sr_no'), false);
  const staticBack = H.mapDbToSampleDispatch(staticRow);
  assert.equal(staticBack.dispatchSrNo, 3);

  const staticCustomBack = H.mapDbToSampleDispatch(H.mapSampleDispatchToDb({ ...sample, sampleId: 'CUSTOM-ID-99', dispatchSrNo: 4, history: [] }));
  assert.equal(staticCustomBack.dispatchSrNo, 4);
});


