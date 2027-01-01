import test from 'node:test';
import assert from 'node:assert/strict';
import '../static-helpers.js';
import {
  nwbdcpWaterSources,
  normalizeWaterSourceType,
  normalizeWaterOwnership,
  normalizeWaterStatus,
  bulkSaveWaterSources
} from '../services/nwbdcpStore.js';

const StaticClientHelpers = globalThis.StaticClientHelpers;

test('normalizes bilingual Marathi/English water source types, ownership, and status', () => {
  assert.equal(normalizeWaterSourceType('Handpump'), 'हातपंप');
  assert.equal(normalizeWaterSourceType('HP'), 'हातपंप');
  assert.equal(normalizeWaterSourceType('Borewell'), 'विद्युत पंप');
  assert.equal(normalizeWaterSourceType('विद्युत पंप'), 'विद्युत पंप');
  assert.equal(normalizeWaterSourceType('Well'), 'विहीर');
  assert.equal(normalizeWaterSourceType('PWSS'), 'सार्वजनिक पाणीपुरवठा योजना (नळ योजना)');
  assert.equal(normalizeWaterSourceType('Stand Post'), 'स्टॅन्ड पोस्ट');
  assert.equal(normalizeWaterSourceType('RO'), 'RO Plant');
  assert.equal(normalizeWaterSourceType('UnknownXYZ'), 'इतर');

  assert.equal(normalizeWaterOwnership('Private'), 'खाजगी');
  assert.equal(normalizeWaterOwnership('खाजगी'), 'खाजगी');
  assert.equal(normalizeWaterOwnership('Govt'), 'शासकीय');
  assert.equal(normalizeWaterOwnership(''), 'शासकीय');

  assert.equal(normalizeWaterStatus('Inactive'), 'Inactive');
  assert.equal(normalizeWaterStatus('अकार्यक्षम'), 'Inactive');
  assert.equal(normalizeWaterStatus('बंद'), 'Inactive');
  assert.equal(normalizeWaterStatus('Active'), 'Active');
  assert.equal(normalizeWaterStatus(''), 'Active');
});

test('bulkSaveWaterSources adds valid rows with unique sequential codes, skips/updates duplicates, and applies subcenter/village overrides', () => {
  const initialLen = nwbdcpWaterSources.length;
  try {
    const res1 = bulkSaveWaterSources(
      [
        { rowNo: 2, sourceName: 'UT_TEST शाळा हातपंप १', sourceType: 'Handpump', ownership: 'Govt', location: 'शाळेजवळ' },
        { rowNo: 3, sourceName: 'UT_TEST शाळा हातपंप २', sourceType: 'हातपंप', ownership: 'Private', location: 'चौक' },
        { rowNo: 4, sourceName: '', sourceType: 'विहीर' }
      ],
      { defaultSubcenter: 'भादा', defaultVillage: 'भादा', overrideSubcenterVillage: true, updateDuplicates: false },
      'UnitTest'
    );

    assert.equal(res1.success, true);
    assert.equal(res1.addedCount, 2);
    assert.equal(res1.updatedCount, 0);
    assert.equal(res1.errorCount, 1);
    assert.equal(res1.savedSources.length, 2);
    assert.notEqual(res1.savedSources[0].sourceCode, res1.savedSources[1].sourceCode);
    assert.equal(res1.savedSources[0].subcenter, 'भादा');
    assert.equal(res1.savedSources[0].village, 'भादा');
    assert.equal(res1.savedSources[0].sourceType, 'हातपंप');
    assert.equal(res1.savedSources[1].ownership, 'खाजगी');

    // Re-upload same source with updateDuplicates = false -> skipped
    const resSkip = bulkSaveWaterSources(
      [{ rowNo: 2, subcenter: 'भादा', village: 'भादा', sourceName: 'UT_TEST शाळा हातपंप १', sourceType: 'विहीर', location: 'नवीन ठिकाण' }],
      { updateDuplicates: false },
      'UnitTest'
    );
    assert.equal(resSkip.addedCount, 0);
    assert.equal(resSkip.updatedCount, 0);
    assert.equal(resSkip.skippedCount, 1);

    // Re-upload same source with updateDuplicates = true -> updated
    const resUpd = bulkSaveWaterSources(
      [{ rowNo: 2, subcenter: 'भादा', village: 'भादा', sourceName: 'UT_TEST शाळा हातपंप १', sourceType: 'विहीर', location: 'नवीन ठिकाण' }],
      { updateDuplicates: true },
      'UnitTest'
    );
    assert.equal(resUpd.addedCount, 0);
    assert.equal(resUpd.updatedCount, 1);
    assert.equal(resUpd.savedSources[0].sourceType, 'विहीर');
    assert.equal(resUpd.savedSources[0].location, 'नवीन ठिकाण');
  } finally {
    nwbdcpWaterSources.splice(initialLen);
  }
});

test('StaticClientHelpers.bulkSaveWaterSources matches server bulk upload behavior', () => {
  const state = { waterSources: [], auditLogs: [] };
  const r = StaticClientHelpers.bulkSaveWaterSources(
    state,
    [
      { rowNo: 1, sourceName: 'ST_TEST मुख्य विहीर', sourceType: 'Well', ownership: 'Govt' },
      { rowNo: 2, sourceName: 'ST_TEST मुख्य विहीर', sourceType: 'Well', ownership: 'Private' }
    ],
    { defaultSubcenter: 'लखनगाव', defaultVillage: 'सत्तधरवाडी', overrideSubcenterVillage: true, updateDuplicates: false },
    'StaticTest'
  );
  assert.equal(r.success, true);
  assert.equal(r.addedCount, 1);
  assert.equal(r.skippedCount, 1);
  assert.equal(state.waterSources.length, 1);
  assert.equal(state.waterSources[0].sourceType, 'विहीर');
  assert.equal(state.waterSources[0].subcenter, 'लखनगाव');
  assert.equal(state.waterSources[0].village, 'सत्तधरवाडी');
});
