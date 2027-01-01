import test from 'node:test';
import assert from 'node:assert/strict';

await import('../static-helpers.js');
const H = globalThis.StaticClientHelpers;

test('StaticClientHelpers loads on globalThis', () => {
  assert.ok(H);
  assert.equal(typeof H.computeMonthlyDashboardData, 'function');
  assert.equal(typeof H.buildStaticExportPayload, 'function');
});

test('computeMonthlyDashboardData and computeMonthIndicatorsData compute live totals without hardcoded Sept-2026 numbers', () => {
  const monthMaster = H.createDefaultMonthMaster2026();
  monthMaster[0].newOpd = 500;
  monthMaster[0].mpwFn1 = 100;
  monthMaster[0].mpwFn2 = 150;
  monthMaster[8].newOpd = 42;
  monthMaster[8].mpwFn1 = 11;
  monthMaster[8].mpwFn2 = 22;
  monthMaster[8].anmFn1 = 5;
  monthMaster[8].anmFn2 = 7;

  const bsDataEntry = [
    ['BS_20260910_54P_1', new Date(2026, 8, 10, 12), 'प्रा.आ.केंद्र', 'वैद्यकीय अधिकारी OPD', 'वैद्यकीय अधिकारी', '54P', 'B1', 1, 12, 12],
    ['BS_20260912_54S1_2', new Date(2026, 8, 12, 12), 'भादा', 'श्री एक्स', 'आरोग्य सेवक', '54S1', 'B2', 1, 8, 8]
  ];
  const villageDetails = [
    ['BS_20260910_54P_1', 'वैद्यकीय अधिकारी OPD', new Date(2026, 8, 10, 12), 'भादा', 7, 4, 3, 'प्रा.आ.केंद्र'],
    ['BS_20260910_54P_1', 'वैद्यकीय अधिकारी OPD', new Date(2026, 8, 10, 12), 'आलमला', 5, 2, 3, 'प्रा.आ.केंद्र'],
    ['BS_20260912_54S1_2', 'श्री एक्स', new Date(2026, 8, 12, 12), 'भादा', 8, 4, 4, 'भादा']
  ];

  const dash = H.computeMonthlyDashboardData({
    monthMaster,
    bsDataEntry,
    villageDetails,
    subcenterMaster: [{ name: 'भादा' }],
    dengueEntries: [{ dengueResult: 'Positive', chikungunyaResult: 'Pending' }],
    selectedMonth: 'सप्टेंबर २०२६'
  });

  assert.equal(dash.success, true);
  assert.equal(dash.data.newOpd.monthly, 42);
  assert.equal(dash.data.newOpd.progressive, 542);
  assert.equal(dash.data.bloodSmears.monthly, 12);
  assert.equal(dash.data.fieldSmears, 8);
  assert.equal(dash.data.opdSmears, 12);
  assert.equal(dash.data.totalSmears, 20);
  assert.equal(dash.data.mpw.monthly, 33);
  assert.equal(dash.data.anm.monthly, 12);
  assert.equal(dash.data.dengueSummary.denguePositive, 1);

  const ind = H.computeMonthIndicatorsData({
    monthMaster,
    bsDataEntry,
    villageDetails,
    monthName: 'सप्टेंबर २०२६'
  });
  assert.equal(ind.success, true);
  assert.equal(ind.data.newOpd, 42);
  assert.equal(ind.data.bloodSmears, 12);
  assert.equal(ind.data.opdVillagewise.villages.length, 2);
});

test('validateMonthlyReportData detects mismatch and autoAlignMonthlyReportData repairs it', () => {
  const monthMaster = H.createDefaultMonthMaster2026();
  monthMaster[2].bloodSmears = 5;
  monthMaster[2].feverCases = 9;
  monthMaster[2].treatedCases = 5;

  const bsDataEntry = [
    ['BS_20260305_54P_1', new Date(2026, 2, 5, 12), 'प्रा.आ.केंद्र', 'OPD MO', 'MO', '54P', 'B1', 1, 10, 10]
  ];
  const villageDetails = [
    ['BS_20260305_54P_1', 'OPD MO', new Date(2026, 2, 5, 12), 'Phc भादा', 10, 6, 4, 'प्रा.आ.केंद्र']
  ];

  const badCheck = H.validateMonthlyReportData({
    monthMaster,
    bsDataEntry,
    villageDetails,
    monthName: 'मार्च २०२६'
  });
  assert.equal(badCheck.success, true);
  assert.equal(badCheck.isValid, false);
  assert.equal(badCheck.rule1.passed, false);
  assert.equal(badCheck.rule2.passed, false);

  const alignRes = H.autoAlignMonthlyReportData({
    monthMaster,
    bsDataEntry,
    villageDetails,
    monthName: 'मार्च २०२६'
  });
  assert.equal(alignRes.success, true);
  assert.equal(alignRes.alignedValue, 10);

  const goodCheck = H.validateMonthlyReportData({
    monthMaster,
    bsDataEntry,
    villageDetails,
    monthName: 'मार्च २०२६'
  });
  assert.equal(goodCheck.isValid, true);
});

test('getLatestBundleNumber & getLastParayntValue compute sequential values accurately', () => {
  const bsData = [
    ['BS_20260305_54S1_1', '2026-03-05', 'भादा', 'श्री पाटील', 'MPW', '54S1', 'बंडल क्र-04', 1, 12, 12],
    ['BS_20260401_54S1_2', '2026-04-01', 'भादा', 'श्री पाटील', 'MPW', '54S1', 'बंडल क्र-07', 13, 25, 13],
    ['BS_20261222_54F7V2_1', '2026-12-22T12:00:00.000Z', 'लखनगाव', 'श्रीमती शेख', 'ASHA', '54F7V2', 'बंडल क्र-30', 47, 50, 4],
    ['BS_20261222_54S7A1_2', '2026-12-22T12:00:00.000Z', 'लखनगाव', 'श्री उजळंबे', 'MPW', '54S7A1', 'बंडल क्र-29', 231, 236, 6],
    ['BS_20260402_54S1_3', '2026-04-02', 'भादा', 'श्री पाटील', 'MPW', '54S1', 'B_2026_5', 26, 30, 5]
  ];
  const emps = [{ employeeName: 'श्री पाटील', upkendra: 'भादा', bsCode: '54S1' }];

  assert.equal(H.getLatestBundleNumber(bsData, '2026-04-01'), 7);
  assert.equal(H.getLatestBundleNumber(bsData, '2026-12-22'), 30);
  assert.equal(H.getLatestBundleNumber(bsData, '2026-04-02'), 5);
  assert.equal(H.getLatestBundleNumber(bsData, '2026-05-01'), 0);
  assert.equal(H.getLastParayntValue(bsData, emps, 'भादा', 'श्री पाटील', '2026-05-01', ''), 30);
});

test('getEmployeeVillageMonthlyData and getEmployeeVillageDistributionSummary return valid analytics', () => {
  const monthMaster = H.createDefaultMonthMaster2026();
  const employees = [
    { id: 'EMP_1', upkendra: 'भादा', employeeName: 'श्री पाटील', designation: 'आरोग्य सेवक (MPW)', category: 'MPW', bsCode: '54S1', villageList: ['भादा'] }
  ];
  const villages = [
    { id: 'VIL_1', villageName: 'भादा', subcenter: 'भादा', population: 5000, houses: 1000, annualSmearTarget: 500 }
  ];
  const subcenters = [{ id: 'SC_1', name: 'भादा', population: 5000, houses: 1000, villages: ['भादा'] }];
  const bsDataEntry = [
    ['BS_20260310_54S1_1', new Date(2026, 2, 10, 12), 'भादा', 'श्री पाटील', 'MPW', '54S1', 'B1', 1, 20, 20]
  ];
  const villageDetails = [
    ['BS_20260310_54S1_1', 'श्री पाटील', new Date(2026, 2, 10, 12), 'भादा', 20, 11, 9, 'भादा']
  ];

  const monthly = H.getEmployeeVillageMonthlyData(
    { monthMaster, bsDataEntry, villageDetails, employeeMaster: employees, villagesMaster: villages, subcenterMaster: subcenters },
    'मार्च २०२६',
    'All',
    'All',
    'All'
  );
  assert.equal(monthly.success, true);
  assert.equal(monthly.summary.totalSmears, 20);
  assert.equal(monthly.employees[0].totalMale, 11);

  const dist = H.getEmployeeVillageDistributionSummary({ subcenterMaster: subcenters, villagesMaster: villages, employeeMaster: employees });
  assert.equal(dist.overallStats.totalEmployees, 1);
  assert.equal(dist.overallStats.totalPopulation, 5000);
});

test('transferEmployee handles both object payload and positional arguments and generates audit transfer record', () => {
  const employees = [{ id: 'EMP_1', upkendra: 'भादा', employeeName: 'श्री पाटील', designation: 'आरोग्य सेवक (MPW)', category: 'MPW', bsCode: '54S1', villageList: ['भादा'] }];
  const villages = [
    { id: 'VIL_1', villageName: 'भादा', subcenter: 'भादा', assignedEmployees: ['श्री पाटील (MPW)'] },
    { id: 'VIL_2', villageName: 'आलमला', subcenter: 'आलमला', assignedEmployees: [] }
  ];
  const transfers = [];

  const res = H.transferEmployee(
    { employees, villages, subcenters: [], transfers },
    { employeeId: 'EMP_1', toSubcenter: 'आलमला', appliedVillages: ['आलमला'], newBsCode: '54S2', reason: 'नियमित बदली', orderNumber: 'ORD-99' }
  );
  assert.equal(res.success, true);
  assert.equal(res.employee.upkendra, 'आलमला');
  assert.equal(res.employee.bsCode, '54S2');
  assert.deepEqual(res.employee.villageList, ['आलमला']);
  assert.equal(transfers.length, 1);
  assert.equal(transfers[0].orderNo, 'ORD-99');
  assert.equal(villages[0].assignedEmployees.length, 0);
  assert.equal(villages[1].assignedEmployees.length, 1);
});

test('CSV importers parse BS Data, Village Details, Month Master, Master Data, and Dengue entries', () => {
  const monthMaster = H.createDefaultMonthMaster2026();
  const bsDataEntry = [];
  const bsCsv = 'BS ID,दिनांक,उपकेंद्र,कर्मचारी नाव,पद,BS Code,बंडल क्र.,पासून,पर्यंत,एकूण\nBS_20260105_54S4_1,05-01-2026,मंगरूळ,श्री शिंदे,MPW,54S4,B_2026_1,1,14,14';
  const bsRes = H.importBsDataEntryCsv({ bsDataEntry, monthMaster }, bsCsv, true);
  assert.equal(bsRes.success, true);
  assert.equal(bsRes.count, 1);
  assert.equal(bsDataEntry[0][9], 14);

  const villageDetails = [];
  const vCsv = 'BS ID,कर्मचारी नाव,दिनांक,गाव,एकूण नमुने,पुरुष,स्त्री,उपकेंद्र\nBS_20260105_54S4_1,श्री शिंदे,05-01-2026,मंगरूळ,14,8,6,मंगरूळ';
  const vRes = H.importVillageDetailsCsv({ villageDetails, bsDataEntry, monthMaster }, vCsv, true);
  assert.equal(vRes.success, true);
  assert.equal(vRes.count, 1);

  const mCsv = 'महिना,नवीन OPD,तापाचे रुग्ण,रक्त नमुणे\nजानेवारी २०२६,2500,120,120';
  const mRes = H.importMonthMasterCsv({ monthMaster }, mCsv);
  assert.equal(mRes.success, true);
  assert.equal(monthMaster[0].newOpd, 2500);
  assert.equal(monthMaster[0].bloodSmears, 120);

  const employees = [];
  const villages = [];
  const masterCsv = 'उपकेंद्र,कर्मचारी नाव,पदनाम,BS Code,गावांची यादी\nभादा,श्री सुर्यवंशी,आरोग्य सेवक (MPW),54S1,"भादा, शिंदेवाडी"';
  const masterRes = H.importMasterDataCsv({ employees, villages }, masterCsv);
  assert.equal(masterRes.success, true);
  assert.equal(employees.length, 1);
  assert.equal(employees[0].villageList.length, 2);

  const dengueEntries = [];
  const dCsv = 'Patient Name,Village,Age,Sex,Collection Date,Dengue\nराहुल देशमुख,भादा,32,Male,10-01-2026,Positive';
  const dRes = H.importDengueOldDataCsv({ dengueEntries }, dCsv, true);
  assert.equal(dRes.success, true);
  assert.equal(dRes.entries[0].dengueResult, 'Positive');
});

test('GMC forwarding letter and NIV case sheets match official templates and generate printable HTML', () => {
  const dengueEntries = [
    {
      id: 'DEN_1',
      patientName: 'PUNUM MOHAN KATRE',
      mobile: '9689545581',
      village: 'भादा',
      age: 26,
      sex: 'FEMALE',
      patientRegNo: '27-36970252',
      dateOnset: '2026-12-29',
      dateCollection: '2026-12-30',
      dengueResult: 'Negative'
    },
    {
      id: 'DEN_2',
      patientName: 'ASIF JINDA SHAIKH',
      mobile: '7773993861',
      village: 'वडजी',
      age: 34,
      sex: 'MALE',
      patientRegNo: '27-36970393',
      dateOnset: '2026-12-30',
      dateCollection: '2026-12-30',
      dengueResult: 'Negative'
    }
  ];

  const gmc = H.generateGmcForwardingLetter({ dengueEntries }, '2026-12-30', 'OUT/101');
  assert.equal(gmc.success, true);
  assert.equal(gmc.count, 2);
  assert.ok(gmc.html.includes('महाराष्ट्र शासन'));
  assert.ok(gmc.html.includes('प्राथमिक आरोग्य केंद्र, भादा, ता. औसा, जि. लातूर'));
  assert.ok(gmc.html.includes('जा.क्र. प्राआकें/भादा/डेंगी-नमुने/'));
  assert.ok(gmc.html.includes('OUT/101'));
  assert.ok(gmc.html.includes('दिनांक: 30-12-2026'));
  assert.ok(gmc.html.includes('प्रयोगशाळा अधिकारी'));
  assert.ok(gmc.html.includes('शासकीय वैद्यकीय महाविद्यालय (GMC)'));
  assert.ok(gmc.html.includes('PUNUM MOHAN KATRE'));
  assert.ok(gmc.html.includes('ASIF JINDA SHAIKH'));
  assert.ok(gmc.html.includes('Dr. Patil S.S.'));

  const gmcBlankOutward = H.generateGmcForwardingLetter({ dengueEntries }, '2026-12-30', '');
  assert.equal(gmcBlankOutward.success, true);
  assert.ok(gmcBlankOutward.html.includes('/2026'));
  assert.ok(!gmcBlankOutward.html.includes('/2026/2026'));

  const niv = H.generateNivCaseHistorySheets({ dengueEntries }, ['DEN_1', 'DEN_2']);
  assert.equal(niv.success, true);
  assert.equal(niv.count, 2);
  assert.ok(niv.html.includes('National Institute of Virology'));
  assert.ok(niv.html.includes('20 A Dr. Ambedkar Road Post Box No 11 Pune 411 001'));
  assert.ok(niv.html.includes('Case history sheet for Dengue / Chikungunya fever'));
  assert.ok(niv.html.includes('Information Required to Accompany Specimen:-'));
  assert.ok(niv.html.includes('27-36970252'));
  assert.ok(niv.html.includes('29-12-2026'));
  assert.ok(niv.html.includes('30-12-2026'));
  assert.ok(niv.html.includes('10. Haemorrhagic Manifestation'));
  assert.ok(niv.html.includes('Signature of Medical Officer'));
  assert.ok(niv.html.includes('9689686901'));
  assert.ok(niv.html.includes('page-break-after:always'));
});

test('buildStaticExportPayload resolves every export & template endpoint cleanly', () => {
  const state = {
    employees: [{ id: 'E1', upkendra: 'भादा', employeeName: 'A', designation: 'MPW', bsCode: '54S1', villageList: ['भादा'] }],
    villages: [{ id: 'V1', villageName: 'भादा', subcenter: 'भादा', population: 1000 }],
    subcenters: [{ id: 'S1', name: 'भादा', population: 1000, villages: ['भादा'] }],
    transfers: [],
    bsDataEntry: [['BS_1', new Date(2026, 0, 5), 'भादा', 'A', 'MPW', '54S1', 'B1', 1, 5, 5]],
    villageDetails: [['BS_1', 'A', new Date(2026, 0, 5), 'भादा', 5, 3, 2, 'भादा']],
    monthMaster: H.createDefaultMonthMaster2026(),
    dengueEntries: [{ id: 'D1', patientName: 'P1', village: 'भादा', age: 20, sex: 'MALE', dateCollection: '2026-01-05' }],
    waterSources: [{ id: 'WS-BHD-WLL-001', subcenter: 'भादा', village: 'भादा', sourceName: 'विहीर १', sourceType: 'विहीर', status: 'Active' }],
    sampleDispatches: [{ sampleId: 'NWBDCP-20260105-0001', dispatchDate: '2026-01-05', subcenter: 'भादा', village: 'भादा', sourceName: 'विहीर १', result: 'पिण्यास योग्य' }]
  };

  const routes = [
    '/api/export/employees.csv',
    '/api/export/master-data.csv',
    '/api/export/villages.csv',
    '/api/export/subcenters.csv',
    '/api/export/transfers.csv',
    '/api/export/bs-data.csv',
    '/api/export/village-details.csv',
    '/api/export/month-master.csv',
    '/api/export/monthly-indicators.csv',
    '/api/export/dengue-samples.xlsx',
    '/api/export/nwbdcp-water-sources.xlsx',
    '/api/export/nwbdcp-samples.xlsx',
    '/api/export/nwbdcp-template.xlsx',
    '/api/export/upload-template/bsData.xlsx',
    '/api/export/upload-template/village.csv',
    '/api/download-dengue-template',
    '/api/download-dengue-excel-template',
    '/api/download-dengue-english-template'
  ];

  routes.forEach(r => {
    const payload = H.buildStaticExportPayload(r, state);
    assert.ok(payload, `Expected export payload for ${r}`);
    assert.ok(Array.isArray(payload.headers) && payload.headers.length > 0);
    assert.ok(Array.isArray(payload.rows));
    const csv = H.toUtf8CsvString(payload.headers, payload.rows);
    assert.ok(csv.startsWith('\uFEFF'));
  });
});

test('NWBDCP pure domain helpers support source CRUD, dispatch, lab results, retests, reports, and historical import', () => {
  const waterSources = [];
  const sampleDispatches = [];
  const retests = [];
  const auditLogs = [];

  const srcRes = H.saveWaterSource({ waterSources, auditLogs }, {
    subcenter: 'भादा',
    village: 'भादा',
    sourceName: 'मुख्य विहीर',
    sourceType: 'विहीर'
  });
  assert.equal(srcRes.success, true);
  assert.equal(waterSources.length, 1);

  const togRes = H.toggleWaterSourceStatus({ waterSources, auditLogs }, srcRes.source.id);
  assert.equal(togRes.success, true);
  assert.equal(togRes.source.status, 'Inactive');
  H.toggleWaterSourceStatus({ waterSources, auditLogs }, srcRes.source.id);

  const dispRes = H.dispatchWaterSamples({ sampleDispatches, auditLogs }, {
    collectionDate: '2026-04-01',
    dispatchDate: '2026-04-01',
    selectedSources: [srcRes.source, { ...srcRes.source, id: 'SRC_2', sourceCode: 'WS-2', sourceName: 'शाळा हातपंप', sourceType: 'हातपंप' }]
  });
  assert.equal(dispRes.success, true);
  const sId = dispRes.records[0].sampleId;
  const sId2 = dispRes.records[1].sampleId;

  // Reject when any selected sample is missing an individual result
  const missingRes = H.updateLabResults({ sampleDispatches, auditLogs }, {
    sampleIds: [sId, sId2],
    individualResults: { [sId]: 'पिण्यास अयोग्य' },
    reportReceivedDate: '2026-04-03',
    reportCopy: { reportFileName: 'rep.pdf', reportFileUrl: 'https://drive.google.com/file/d/abc/view' }
  });
  assert.equal(missingRes.success, false);

  // Common report date + common report copy, individual योग्य / अयोग्य results
  const labRes = H.updateLabResults({ sampleDispatches, auditLogs }, {
    sampleIds: [sId, sId2],
    individualResults: {
      [sId]: 'पिण्यास अयोग्य',
      [sId2]: 'पिण्यास योग्य'
    },
    reportReceivedDate: '2026-04-03',
    labRefNo: 'L/2026/101',
    reportCopy: { reportFileName: 'rep.pdf', reportFileUrl: 'https://drive.google.com/file/d/abc/view' }
  });
  assert.equal(labRes.success, true);
  assert.equal(labRes.suitableCount, 1);
  assert.equal(labRes.unsuitableCount, 1);
  assert.equal(sampleDispatches[0].result, 'पिण्यास अयोग्य');
  assert.equal(sampleDispatches[1].result, 'पिण्यास योग्य');
  assert.equal(sampleDispatches[0].status, 'अहवाल अपडेट पूर्ण');
  assert.equal(sampleDispatches[1].status, 'अहवाल अपडेट पूर्ण');
  assert.equal(sampleDispatches[0].reportFileUrl, 'https://drive.google.com/file/d/abc/view');
  assert.equal(sampleDispatches[1].reportFileUrl, 'https://drive.google.com/file/d/abc/view');

  const rtRes = H.createRetestForSample({ sampleDispatches, retests, auditLogs }, {
    originalSampleId: sId,
    actionTaken: 'TCL क्लोरिनेशन केले'
  });
  assert.equal(rtRes.success, true);
  assert.equal(retests.length, 1);

  const rtUpd = H.updateRetestResult({ sampleDispatches, retests, auditLogs }, {
    retestId: rtRes.retestRecord.retestId,
    retestResult: 'पिण्यास योग्य'
  });
  assert.equal(rtUpd.success, true);

  const rep = H.generateNwbdcpReports({ sampleDispatches, waterSources, retests }, 'UNSUITABLE', {});
  assert.equal(rep.summary.contaminated, 1);

  const histRes = H.importHistoricalWaterSamples({ waterSources, sampleDispatches, auditLogs }, [
    { subcenter: 'आलमला', village: 'आलमला', sourceName: 'जुनी विहीर', dispatchDate: '2026-01-15', result: 'पिण्यास योग्य' }
  ]);
  assert.equal(histRes.success, true);
  assert.equal(histRes.importedCount, 1);
});

test('Supabase mappers match snake_case schema keys including composite NVBDCP_VillageDetails id', () => {
  const vd = H.mapVillageDetailToDb(['BS_1', 'Emp', '2026-01-05', 'भादा', 5, 3, 2, 'भादा']);
  assert.equal(vd.id, 'BS_1__भादा');
  assert.equal(vd.sample_count, 5);

  const rt = H.mapRetestToDb({ retestId: 'RET-1', originalSampleId: 'NWBDCP-1', actionTaken: 'TCL', subcenter: 'भादा' });
  assert.equal(rt.retest_id, 'RET-1');
  assert.ok(rt.corrective_action.includes('TCL'));
});

test('transferEmployee supports OUT_OF_PHC with custom transferDate, preserves previous subcenter work, and keeps DB payloads schema-safe', () => {
  const employees = [
    { id: 'EMP_1', employeeName: 'सौ. सुनीता पाटील', designation: 'आशा स्वयंसेविका (ASHA)', category: 'ASHA', upkendra: 'भादा', bsCode: '101', mobile: '9999999999', villageList: ['भादा'] },
    { id: 'EMP_2', employeeName: 'श्री महेश कदम', designation: 'आरोग्य सेवक (MPW)', category: 'MPW', upkendra: 'भादा', bsCode: '102', mobile: '8888888888', villageList: ['भादा'] }
  ];
  const villages = [
    { id: 'V1', villageName: 'भादा', subcenter: 'भादा', ashaName: 'सौ. सुनीता पाटील', assignedEmployees: ['सौ. सुनीता पाटील (ASHA)', 'श्री महेश कदम (MPW)'] },
    { id: 'V2', villageName: 'बोरगाव', subcenter: 'बोरगाव', ashaName: '', assignedEmployees: [] }
  ];
  const transfers = [];
  const bsDataEntry = [
    ['BS_1', new Date(2026, 8, 10, 12), 'भादा', 'सौ. सुनीता पाटील', 'आशा स्वयंसेविका (ASHA)', '101', 'B1', 1, 10, 10],
    ['BS_2', new Date(2026, 8, 12, 12), 'भादा', 'श्री महेश कदम', 'आरोग्य सेवक (MPW)', '102', 'B2', 1, 8, 8]
  ];

  // 1. Transfer Out of PHC
  const outRes = H.transferEmployee(
    { employees, villages, subcenters: [], transfers },
    {
      employeeId: 'EMP_1',
      transferType: 'OUT_OF_PHC',
      transferDate: '2026-10-15',
      destinationName: 'प्रा.आ.केंद्र किल्लारी',
      orderNumber: 'जा.क्र. 45/2026',
      reason: 'प्रा.आ.केंद्राबाहेर बदली (Transfer Out of PHC)'
    }
  );
  assert.equal(outRes.success, true);
  assert.equal(outRes.isOutOfPhc, true);
  assert.equal(employees[0].upkendra, 'प्रा.आ.केंद्राबाहेर बदली (प्रा.आ.केंद्र किल्लारी)');
  assert.deepEqual(employees[0].villageList, []);
  assert.equal(villages[0].ashaName, '');
  assert.ok(!villages[0].assignedEmployees.some(x => x.includes('सुनीता पाटील')));
  assert.equal(outRes.affectedVillages.length, 1);
  assert.equal(outRes.transferRecord.dateFormatted, '15/10/2026');
  assert.ok(outRes.transferRecord.date.startsWith('2026-10-15'));

  // 2. Verify live Supabase payloads do NOT include missing columns
  const empDb = H.mapEmployeeToDb(outRes.employee);
  for (const forbidden of ['category', 'status', 'transfer_date', 'previous_upkendra']) {
    assert.equal(Object.prototype.hasOwnProperty.call(empDb, forbidden), false, `NVBDCP_Employees must not contain ${forbidden}`);
  }
  const trDb = H.mapTransferToDb(outRes.transferRecord);
  for (const forbidden of ['transfer_type', 'updated_at']) {
    assert.equal(Object.prototype.hasOwnProperty.call(trDb, forbidden), false, `NVBDCP_TransferHistory must not contain ${forbidden}`);
  }
  assert.equal(trDb.old_upkendra, 'भादा');
  assert.equal(trDb.new_upkendra, 'प्रा.आ.केंद्राबाहेर बदली (प्रा.आ.केंद्र किल्लारी)');
  assert.deepEqual(trDb.new_villages, []);

  // 3. Internal transfer preserves previous subcenter work
  const intRes = H.transferEmployee(
    { employees, villages, subcenters: [], transfers },
    {
      employeeId: 'EMP_2',
      transferType: 'INTERNAL',
      transferDate: '2026-11-20',
      toSubcenter: 'बोरगाव',
      appliedVillages: ['बोरगाव'],
      orderNumber: 'जा.क्र. 50/2026'
    }
  );
  assert.equal(intRes.success, true);
  assert.equal(employees[1].upkendra, 'बोरगाव');
  assert.deepEqual(employees[1].villageList, ['बोरगाव']);
  assert.ok(villages[1].assignedEmployees.some(x => x.includes('महेश कदम')));

  // 4. Both transferred employees remain selectable under previous subcenter 'भादा' with transfer dates
  const regEmps = H.getEmployeesForRegisterSubcenter(employees, bsDataEntry, transfers, 'भादा');
  const sunita = regEmps.find(e => e.employeeName === 'सौ. सुनीता पाटील');
  const mahesh = regEmps.find(e => e.employeeName === 'श्री महेश कदम');
  assert.ok(sunita, 'Out-of-PHC transferred employee must still appear in previous subcenter register dropdown');
  assert.ok(sunita.label.includes('प्रा.आ.केंद्राबाहेर बदली'));
  assert.ok(sunita.label.includes('15/10/2026'));
  assert.ok(mahesh, 'Internally transferred employee must still appear in previous subcenter register dropdown');
  assert.ok(mahesh.label.includes('बोरगाव'));
  assert.ok(mahesh.label.includes('20/11/2026'));

  // 5. Register footer HTML renders Transfer Date & details clearly
  const footerOut = H.buildTransferRegisterFooterHtml(transfers, 'सौ. सुनीता पाटील', 'भादा');
  assert.ok(footerOut.includes('बदली दिनांक: 15/10/2026'));
  assert.ok(footerOut.includes('प्रा.आ.केंद्र किल्लारी'));
  assert.ok(footerOut.includes('जा.क्र. 45/2026'));

  const footerInt = H.buildTransferRegisterFooterHtml(transfers, 'श्री महेश कदम', 'भादा');
  assert.ok(footerInt.includes('बदली दिनांक: 20/11/2026'));
  assert.ok(footerInt.includes('भादा → बोरगाव'));
});

test('2025 monthly report helpers isolate years, compute live OPD summaries, and validate synthetic months cleanly', () => {
  const monthMaster2026 = H.createDefaultMonthMaster2026();
  monthMaster2026[8].newOpd = 500;
  monthMaster2026[8].bloodSmears = 99;
  monthMaster2026[8].feverCases = 99;
  monthMaster2026[8].treatedCases = 99;

  // Parsing & listing
  const pMarathi = H.parseMonthAndYear('ऑगस्ट २०२५');
  assert.deepEqual(pMarathi, { monthIndex: 7, year: 2025, name: 'ऑगस्ट २०२५' });
  const pIso = H.parseMonthAndYear('2025-12');
  assert.deepEqual(pIso, { monthIndex: 11, year: 2025, name: 'डिसेंबर २०२५' });

  const months2025 = H.getMonthsListForYear(2025);
  assert.equal(months2025.length, 12);
  assert.equal(months2025[0], 'जानेवारी २०२५');
  assert.equal(months2025[11], 'डिसेंबर २०२५');

  const years = H.getAvailableReportYears(monthMaster2026, [], []);
  assert.deepEqual(years, [Math.max(2027, new Date().getFullYear()), 2026, 2025]);

  // Synthetic 2025 month does NOT collide with 2026
  const resSep2025 = H.resolveMonthEntry(monthMaster2026, 'सप्टेंबर २०२५');
  assert.ok(resSep2025);
  assert.equal(resSep2025.isSynthetic, true);
  assert.equal(resSep2025.year, 2025);
  assert.equal(resSep2025.monthIndex, 8);
  assert.equal(resSep2025.startDate.getFullYear(), 2025);
  assert.equal(resSep2025.startDate.getMonth(), 8);
  assert.equal(resSep2025.startDate.getDate(), 1);
  assert.equal(resSep2025.endDate.getFullYear(), 2025);
  assert.equal(resSep2025.endDate.getMonth(), 8);
  assert.equal(resSep2025.endDate.getDate(), 30);
  assert.equal(resSep2025.yearStart.getFullYear(), 2025);
  assert.equal(resSep2025.yearStart.getMonth(), 0);
  assert.equal(resSep2025.yearStart.getDate(), 1);
  assert.equal(resSep2025.priorMonths.length, 0);
  assert.equal(resSep2025.monthObj.mpwFn1, 0);
  assert.equal(resSep2025.monthObj.anmFn1, 0);
  assert.equal(resSep2025.monthObj.newOpd, 0);

  // Exact 2026 month stays non-synthetic with 2026-only priorMonths
  const resSep2026 = H.resolveMonthEntry(monthMaster2026, 'सप्टेंबर २०२६');
  assert.ok(resSep2026);
  assert.equal(resSep2026.isSynthetic, false);
  assert.equal(resSep2026.year, 2026);
  assert.equal(resSep2026.monthObj.newOpd, 500);
  assert.equal(resSep2026.priorMonths.length, 8);

  // Cross-year data isolation in OPD summary, validator & auto-align
  const bsDataEntry = [
    ['BS_20250110_54P_1', '2025-01-10', 'प्रा.आ.केंद्र', 'OPD MO', 'MO', '54P', 'B1', 1, 7, 7],
    ['BS_20250910_54P_2', '2025-09-10', 'प्रा.आ.केंद्र', 'OPD MO', 'MO', '54P', 'B2', 1, 15, 15],
    ['BS_20260910_54P_3', '2026-09-10', 'प्रा.आ.केंद्र', 'OPD MO', 'MO', '54P', 'B3', 1, 99, 99]
  ];
  const villageDetails = [
    ['BS_20250910_54P_2', 'OPD MO', '2025-09-10', 'भादा', 15, 8, 7, 'प्रा.आ.केंद्र'],
    ['BS_20260910_54P_3', 'OPD MO', '2026-09-10', 'भादा', 99, 50, 49, 'प्रा.आ.केंद्र']
  ];

  const opd2025 = H.getOpdBsVillagewiseSummary(monthMaster2026, bsDataEntry, villageDetails, 'सप्टेंबर २०२५');
  assert.equal(opd2025.monthlyTotal, 15);
  assert.equal(opd2025.ytdTotal, 22);

  const val2025 = H.validateMonthlyReportData({
    monthMaster: monthMaster2026,
    bsDataEntry,
    villageDetails,
    monthName: 'सप्टेंबर २०२५'
  });
  assert.equal(val2025.success, true);
  assert.equal(val2025.isSynthetic, true);
  assert.equal(val2025.isValid, true);
  assert.equal(val2025.rule1.bloodSmears, 15);
  assert.equal(val2025.rule2.opdTotal, 15);
  assert.equal(val2025.rule3.priorSmears, 7);
  assert.equal(val2025.rule3.currentSmears, 15);
  assert.equal(val2025.rule3.expectedProg, 22);

  const align2025 = H.autoAlignMonthlyReportData({
    monthMaster: monthMaster2026,
    bsDataEntry,
    villageDetails,
    monthName: 'सप्टेंबर २०२५'
  });
  assert.equal(align2025.success, true);
  assert.equal(align2025.alignedValue, 15);
  assert.ok(align2025.message.includes('सप्टेंबर २०२५'));
});

test('Employee Register year filtering isolates 2025, 2026, and All years cleanly', () => {
  assert.equal(H.formatRegisterYearLabel('2025'), 'सन २०२५');
  assert.equal(H.formatRegisterYearLabel('2026'), 'सन २०२६');
  assert.equal(H.formatRegisterYearLabel('All'), 'सर्व वर्षे');
  assert.equal(H.formatRegisterYearLabel('२०२५'), 'सन २०२५');

  const rows = [
    ['BS_20250410_54S1_1', '2025-04-10', 'भादा', 'श्री जुने कर्मचारी', 'MPW', '54S1', 'B1', 1, 12, 12],
    ['BS_20251222_54S1_2', new Date(2025, 11, 22, 12), 'भादा', 'श्री पाटील', 'MPW', '54S1', 'B2', 13, 22, 10],
    ['BS_20260305_54S1_3', '2026-03-05', 'भादा', 'श्री पाटील', 'MPW', '54S1', 'B3', 1, 15, 15]
  ];

  assert.equal(H.filterRegisterRowsByYear(rows, '2025').length, 2);
  assert.equal(H.filterRegisterRowsByYear(rows, '२०२५').length, 2);
  assert.equal(H.filterRegisterRowsByYear(rows, '2026').length, 1);
  assert.equal(H.filterRegisterRowsByYear(rows, 'All').length, 3);

  const emps2025 = H.getEmployeesForRegisterSubcenter([], rows, [], 'भादा', '2025');
  assert.ok(emps2025.some(e => e.employeeName === 'श्री जुने कर्मचारी'));
  assert.ok(emps2025.some(e => e.employeeName === 'श्री पाटील'));

  const emps2026 = H.getEmployeesForRegisterSubcenter([], rows, [], 'भादा', '2026');
  assert.equal(emps2026.some(e => e.employeeName === 'श्री जुने कर्मचारी'), false);
  assert.ok(emps2026.some(e => e.employeeName === 'श्री पाटील'));
});

test('saveEmployee manages startDate via schema-safe JOINING records and allows editing/clearing old employee fields', () => {
  const employees = [
    {
      id: 'EMP_024',
      employeeName: 'श्रीमती वंदना कांबळे',
      designation: 'आशा स्वयंसेविका (ASHA)',
      category: 'ASHA',
      upkendra: 'प्रा.आ.केंद्राबाहेर बदली (Budhoda)',
      bsCode: '54F1V1',
      mobile: '9876543210',
      startDate: '',
      villageList: []
    }
  ];
  const villages = [];
  const transfers = [
    {
      id: 'TR_1',
      employeeId: 'EMP_024',
      employeeName: 'श्रीमती वंदना कांबळे',
      fromUpkendra: 'भादा',
      toUpkendra: 'प्रा.आ.केंद्राबाहेर बदली (Budhoda)',
      orderNo: 'जा.क्र. 10/2026',
      date: '2026-10-31T12:00:00.000Z',
      dateFormatted: '31/10/2026'
    }
  ];

  // 1. Set startDate and clear mobile on old transferred-out employee
  const resSet = H.saveEmployee(
    { employees, villages, transfers },
    {
      id: 'EMP_024',
      employeeName: 'श्रीमती वंदना कांबळे',
      designation: 'आशा स्वयंसेविका (ASHA)',
      upkendra: 'प्रा.आ.केंद्राबाहेर बदली (Budhoda)',
      bsCode: '54F1V1',
      mobile: '',
      startDate: '2026-02-15',
      appliedVillages: []
    }
  );
  assert.equal(resSet.success, true);
  assert.equal(employees[0].startDate, '2026-02-15');
  assert.equal(employees[0].mobile, '');
  assert.equal(employees[0].upkendra, 'प्रा.आ.केंद्राबाहेर बदली (Budhoda)');
  assert.equal(resSet.removeJoiningId, null);
  assert.ok(resSet.joiningRecord);
  assert.equal(resSet.joiningRecord.id, 'JOIN_EMP_024');
  assert.equal(resSet.joiningRecord.orderNo, 'JOINING');
  assert.equal(resSet.joiningRecord.dateFormatted, '15/02/2026');
  assert.equal(resSet.joiningRecord.startDate, '2026-02-15');
  assert.equal(transfers.filter(H.isJoiningRecord).length, 1);

  // 2. Verify live Supabase payload for NVBDCP_Employees omits start_date
  const empDb = H.mapEmployeeToDb(employees[0]);
  assert.equal(Object.prototype.hasOwnProperty.call(empDb, 'start_date'), false);

  // 3. Verify applyJoiningStartDates hydrates from JOINING record
  const freshEmps = [{ id: 'EMP_024', employeeName: 'श्रीमती वंदना कांबळे', upkendra: 'प्रा.आ.केंद्राबाहेर बदली (Budhoda)' }];
  H.applyJoiningStartDates(freshEmps, transfers);
  assert.equal(freshEmps[0].startDate, '2026-02-15');
  assert.equal(H.getEmployeeStartDate(freshEmps[0], transfers), '2026-02-15');

  // 4. Update startDate in-place (no duplicate JOINING record)
  const resUpd = H.saveEmployee(
    { employees, villages, transfers },
    {
      id: 'EMP_024',
      employeeName: 'श्रीमती वंदना कांबळे',
      designation: 'आशा स्वयंसेविका (ASHA)',
      upkendra: 'प्रा.आ.केंद्राबाहेर बदली (Budhoda)',
      startDate: '2026-03-01',
      appliedVillages: []
    }
  );
  assert.equal(resUpd.success, true);
  assert.equal(employees[0].startDate, '2026-03-01');
  assert.equal(transfers.filter(H.isJoiningRecord).length, 1);
  assert.equal(transfers.find(H.isJoiningRecord).dateFormatted, '01/03/2026');

  // 5. Transfer info ignores JOINING as a transfer while exposing joiningDate
  const trInfo = H.getEmployeeTransferInfo(transfers, 'श्रीमती वंदना कांबळे', 'भादा');
  assert.equal(trInfo.hasTransfer, true);
  assert.equal(trInfo.allTransfers.length, 1);
  assert.equal(trInfo.joiningDate, '2026-03-01');
  assert.equal(trInfo.joiningDateFormatted, '01/03/2026');

  // 6. Active period & register filtering
  const active = H.getEmployeeActivePeriod(employees[0], transfers, 'भादा');
  assert.equal(active.startDateIso, '2026-03-01');
  assert.equal(active.startDateFormatted, '01/03/2026');
  assert.equal(active.endDateIso, '2026-10-31');
  assert.equal(active.endDateFormatted, '31/10/2026');
  assert.equal(H.isEmployeeActiveInPeriod(employees[0], transfers, '2026-02-01', '2026-02-28', 'भादा'), false);
  assert.equal(H.isEmployeeActiveInPeriod(employees[0], transfers, '2026-03-01', '2026-03-31', 'भादा'), true);
  assert.equal(H.isEmployeeActiveInPeriod(employees[0], transfers, '2026-10-01', '2026-10-31', 'भादा'), true);
  assert.equal(H.isEmployeeActiveInPeriod(employees[0], transfers, '2026-11-01', '2026-11-30', 'भादा'), false);

  // Register dropdown excludes employee with zero BS rows outside active year
  const newEmp = { id: 'EMP_NEW', employeeName: 'श्री नवीन सेवक', upkendra: 'भादा', startDate: '2026-03-01' };
  const joinOnlyTransfers = [H.buildJoiningRecord(newEmp, '2026-03-01')];
  const reg2025 = H.getEmployeesForRegisterSubcenter([newEmp], [], joinOnlyTransfers, 'भादा', '2025');
  assert.equal(reg2025.some(e => e.employeeName === 'श्री नवीन सेवक'), false);
  const reg2026 = H.getEmployeesForRegisterSubcenter([newEmp], [], joinOnlyTransfers, 'भादा', '2026');
  assert.equal(reg2026.some(e => e.employeeName === 'श्री नवीन सेवक'), true);

  // 7. Register footer HTML renders green joining row separately from orange transfer row
  const joinOnlyFooter = H.buildTransferRegisterFooterHtml(joinOnlyTransfers, 'श्री नवीन सेवक', 'भादा', '2026-03-01');
  assert.ok(joinOnlyFooter.includes('रुजू दिनांक (Start Date): 01/03/2026'));
  assert.equal(joinOnlyFooter.includes('बदली नोंद व दिनांक'), false);

  const bothFooter = H.buildTransferRegisterFooterHtml(transfers, 'श्रीमती वंदना कांबळे', 'भादा', '2026-03-01');
  assert.ok(bothFooter.includes('रुजू दिनांक (Start Date): 01/03/2026'));
  assert.ok(bothFooter.includes('बदली दिनांक: 31/10/2026'));

  // 8. Clearing startDate removes JOINING record cleanly and returns removeJoiningId
  const resClear = H.saveEmployee(
    { employees, villages, transfers },
    {
      id: 'EMP_024',
      employeeName: 'श्रीमती वंदना कांबळे',
      designation: 'आशा स्वयंसेविका (ASHA)',
      upkendra: 'प्रा.आ.केंद्राबाहेर बदली (Budhoda)',
      startDate: '',
      appliedVillages: []
    }
  );
  assert.equal(resClear.success, true);
  assert.equal(employees[0].startDate, '');
  assert.equal(resClear.joiningRecord, null);
  assert.equal(resClear.removeJoiningId, 'JOIN_EMP_024');
  assert.equal(transfers.filter(H.isJoiningRecord).length, 0);
});

test('normalizeMonthIndicatorUpdate syncs opd/newOpd, updates downstream progressives, supports zero, and isolates years', () => {
  const monthMaster = H.createDefaultMonthMaster2026();
  monthMaster[0].newOpd = 300;
  monthMaster[0].opd = 300;

  // 1. Payload sending `opd` updates both `newOpd` and `opd`, recalculates progressive, and maps to Supabase
  const res1 = H.normalizeMonthIndicatorUpdate(monthMaster, {
    monthName: 'सप्टेंबर २०२६',
    opd: 470,
    progOpd: 9999, // stale client-supplied progOpd must be recomputed accurately
    chloroquineSpent: 35,
    mpwFn1: 10,
    mpwFn2: 15,
    anmFn1: 8,
    anmFn2: 12
  });
  assert.equal(res1.success, true);
  assert.equal(res1.monthObj.newOpd, 470);
  assert.equal(res1.monthObj.opd, 470);
  assert.equal(res1.monthObj.priorOpdSum, 300);
  assert.equal(res1.monthObj.progNewOpd, 770);
  assert.equal(res1.monthObj.progOpd, 770);
  const dbRow = H.mapMonthToDb(res1.monthObj);
  assert.equal(dbRow.new_opd, 470);
  assert.equal(dbRow.prog_new_opd, 770);

  // Dashboard & indicator readers match saved value
  const ind = H.computeMonthIndicatorsData({ monthMaster, bsDataEntry: [], villageDetails: [], monthName: 'सप्टेंबर २०२६' });
  assert.equal(ind.data.newOpd, 470);
  assert.equal(ind.data.progNewOpd, 770);
  const dash = H.computeMonthlyDashboardData({ monthMaster, bsDataEntry: [], villageDetails: [], subcenterMaster: [], dengueEntries: [], selectedMonth: 'सप्टेंबर २०२६' });
  assert.equal(dash.data.newOpd.monthly, 470);
  assert.equal(dash.data.newOpd.progressive, 770);

  // 2. Updating an earlier month propagates cleanly to later months
  H.normalizeMonthIndicatorUpdate(monthMaster, { monthName: 'जानेवारी २०२६', opd: 500 });
  const septAfter = monthMaster.find(m => m.name === 'सप्टेंबर २०२६');
  assert.equal(septAfter.priorOpdSum, 500);
  assert.equal(septAfter.progNewOpd, 970);

  // 3. Setting opd to 0 persists 0 cleanly instead of keeping old non-zero value
  H.normalizeMonthIndicatorUpdate(monthMaster, { monthName: 'सप्टेंबर २०२६', opd: 0, progOpd: 970 });
  assert.equal(septAfter.newOpd, 0);
  assert.equal(septAfter.opd, 0);
  assert.equal(septAfter.progNewOpd, 500);

  // 4. Adding/updating a 2025 month does NOT pollute 2026 progressives
  const res2025 = H.normalizeMonthIndicatorUpdate(monthMaster, { monthName: 'डिसेंबर २०२५', newOpd: 1200 });
  assert.equal(res2025.success, true);
  assert.equal(res2025.monthObj.name, 'डिसेंबर २०२५');
  assert.equal(res2025.monthObj.newOpd, 1200);
  assert.equal(res2025.monthObj.progNewOpd, 1200);

  const jan2026 = monthMaster.find(m => m.name === 'जानेवारी २०२६');
  assert.equal(jan2026.priorOpdSum, 0);
  assert.equal(jan2026.progNewOpd, 500);
});

