import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

import {
  getMonthDocId,
  getMonthChronologicalOrder
} from '../services/supabaseStore.js';
import { monthMaster, resolveMonthEntry, generatedReports } from '../data/store.js';
import {
  generateMonthlyReportWebApp,
  getVillageDatewiseBloodSampleData
} from '../services/reports.js';

function loadStaticHelpers() {
  const code = fs.readFileSync('static-helpers.js', 'utf8');
  const context = { window: {}, globalThis: {} };
  context.window = context;
  context.globalThis = context;
  vm.runInNewContext(code, context);
  return context.StaticClientHelpers;
}

test('StaticClientHelpers orders January 2027 immediately after December 2026 and resolves defaults by year', () => {
  const H = loadStaticHelpers();
  const months = H.getChronologicalMonthsList([], 2026);
  const dec2026Idx = months.indexOf('डिसेंबर २०२६');
  const jan2027Idx = months.indexOf('जानेवारी २०२७');

  assert.notEqual(dec2026Idx, -1);
  assert.equal(jan2027Idx, dec2026Idx + 1);
  assert.equal(months[months.length - 1], 'डिसेंबर २०२७');

  assert.equal(H.getDefaultMonthName(months, new Date(2027, 0, 15)), 'जानेवारी २०२७');
  assert.equal(H.getDefaultMonthName(months, new Date(2026, 11, 31)), 'डिसेंबर २०२६');

  const years = H.getAvailableReportYears([], [], []);
  assert.ok(years.includes(2027));
  assert.ok(years.includes(2026));
  assert.ok(years.includes(2025));
  assert.ok(years[0] >= 2027);
});

test('2027 monthly indicators and reports stay completely isolated from 2026 data', () => {
  const H = loadStaticHelpers();
  const mm = H.createDefaultMonthMaster2026();
  mm[11].newOpd = 850;
  H.recalculateAllMonthProgressives(mm);

  const upd = H.normalizeMonthIndicatorUpdate(mm, {
    monthName: 'जानेवारी २०२७',
    newOpd: 120,
    mpwFn1: 45,
    mpwFn2: 50
  });
  assert.equal(upd.success, true);
  assert.equal(upd.monthObj.name, 'जानेवारी २०२७');
  assert.equal(upd.monthObj.priorOpdSum, 0);
  assert.equal(upd.monthObj.progNewOpd, 120);

  const sortedChrono = H.getChronologicalMonthsList(mm, 2026);
  assert.equal(sortedChrono[12], 'जानेवारी २०२७');
});

test('supabaseStore produces unique 2027 month IDs and chronological sort order past Dec 2026', () => {
  assert.equal(getMonthDocId('जानेवारी २०२६'), 'MONTH_2026_01');
  assert.equal(getMonthDocId('डिसेंबर २०२६'), 'MONTH_2026_12');
  assert.equal(getMonthDocId('जानेवारी २०२७'), 'MONTH_2027_01');
  assert.equal(getMonthDocId('डिसेंबर २०२७'), 'MONTH_2027_12');

  const dec2026Order = getMonthChronologicalOrder('डिसेंबर २०२६');
  const jan2027Order = getMonthChronologicalOrder('जानेवारी २०२७');
  assert.ok(jan2027Order > dec2026Order);
});

test('Backend monthMaster, resolveMonthEntry, and reports support January 2027 after December 2026', () => {
  const decIdx = monthMaster.findIndex(m => m.name === 'डिसेंबर २०२६');
  const jan27Idx = monthMaster.findIndex(m => m.name === 'जानेवारी २०२७');
  assert.notEqual(decIdx, -1);
  assert.equal(jan27Idx, decIdx + 1);

  const resJan27 = resolveMonthEntry('जानेवारी २०२७');
  assert.ok(resJan27);
  assert.equal(resJan27.year, 2027);
  assert.equal(resJan27.monthIndex, 0);
  assert.equal(resJan27.startDate.getFullYear(), 2027);
  assert.equal(resJan27.endDate.getFullYear(), 2027);
  assert.equal(resJan27.endDate.getDate(), 31);

  const monthlyRep = generateMonthlyReportWebApp('जानेवारी २०२७');
  assert.equal(monthlyRep.success, true);
  assert.ok(String(monthlyRep.message || '').includes('जानेवारी २०२७'));
  const repId = String(monthlyRep.url || '').split('/').pop();
  const repHtml = generatedReports.get(repId) || '';
  assert.ok(repHtml.includes('जानेवारी २०२७'));

  const vbsRep = getVillageDatewiseBloodSampleData('जानेवारी २०२७', 'All');
  assert.equal(vbsRep.success, true);
  assert.equal(vbsRep.targetYear, 2027);
  assert.equal(vbsRep.targetMonthIdx, 0);
  assert.equal(vbsRep.daysInMonth, 31);
  assert.ok(String(vbsRep.monthName).includes('२०२७'));
});
