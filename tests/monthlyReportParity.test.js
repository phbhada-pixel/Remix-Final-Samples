import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { createRequire } from 'node:module';
import * as store from '../data/store.js';
import { generateMonthlyReportWebApp } from '../services/reports.js';

const require = createRequire(import.meta.url);
require('../static-helpers.js');
const StaticClientHelpers = globalThis.StaticClientHelpers;

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');

function loadClientGenerator(filePath) {
  const html = fs.readFileSync(filePath, 'utf8');
  const start = html.indexOf('function generateClientSideMonthlyReportHtml(');
  const end = html.indexOf('async function executeClientSideRpc(', start);
  assert.ok(start > -1 && end > start, `Could not locate generateClientSideMonthlyReportHtml in ${filePath}`);
  const fnCode = html.slice(start, end);
  const ctx = {
    window: { StaticClientHelpers },
    console, Math, Number, String, Array, Object, Set, Map, RegExp, Date, JSON,
    parseInt, parseFloat, isNaN
  };
  vm.createContext(ctx);
  vm.runInContext(fnCode, ctx);
  return ctx.generateClientSideMonthlyReportHtml;
}

const generateIndexMonthlyHtml = loadClientGenerator(path.join(ROOT, 'index.html'));
const generateFormMonthlyHtml = loadClientGenerator(path.join(ROOT, 'Form.html'));

function parseReportMetrics(html) {
  const sec1Match = html.match(/गावनिहाय रक्त नमुना संकलन अहवाल[\s\S]*?<tbody>([\s\S]*?)<\/tbody>/);
  assert.ok(sec1Match, 'Missing Section 1 village table body');
  const trs = [...sec1Match[1].matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/g)].map(m => m[1]);
  const rows = [];
  let grand = null;

  for (const tr of trs) {
    const tds = [...tr.matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)].map(m => m[1].replace(/<[^>]+>/g, '').trim());
    if (tds.some(t => t.includes('एकूण (Grand Total)') || t.includes('एकूण बेरीज'))) {
      grand = tds.slice(1).map(n => parseInt(n, 10));
    } else if (tds.length >= 18) {
      rows.push({
        sr: tds[0],
        upk: tds[1],
        village: tds[2],
        nums: tds.slice(3, 18).map(n => parseInt(n, 10))
      });
    }
  }

  assert.ok(grand && grand.length === 15, 'Missing or malformed Grand Total row');

  for (const r of rows) {
    const [m1, f1, t1, m2, f2, t2, am, af, at, sm, sf, st, gm, gf, gt] = r.nums;
    assert.equal(m1 + f1, t1, `${r.upk}/${r.village}: MPW FN1 M+F != Total`);
    assert.equal(m2 + f2, t2, `${r.upk}/${r.village}: MPW FN2 M+F != Total`);
    assert.equal(am + af, at, `${r.upk}/${r.village}: ANM M+F != Total`);
    assert.equal(sm + sf, st, `${r.upk}/${r.village}: ASHA M+F != Total`);
    assert.equal(m1 + m2 + am + sm, gm, `${r.upk}/${r.village}: Male column sum != gm`);
    assert.equal(f1 + f2 + af + sf, gf, `${r.upk}/${r.village}: Female column sum != gf`);
    assert.equal(t1 + t2 + at + st, gt, `${r.upk}/${r.village}: Total column sum != gt`);
    assert.equal(gm + gf, gt, `${r.upk}/${r.village}: Overall M+F != Overall Total`);
  }

  const colSums = new Array(15).fill(0);
  for (const r of rows) {
    r.nums.forEach((n, i) => {
      colSums[i] += n;
    });
  }
  assert.deepEqual(colSums, grand, 'Vertical sum across all villages must equal Grand Total for all 15 columns');

  assert.equal(grand[0] + grand[1], grand[2], 'Grand MPW FN1 M+F != Total');
  assert.equal(grand[3] + grand[4], grand[5], 'Grand MPW FN2 M+F != Total');
  assert.equal(grand[6] + grand[7], grand[8], 'Grand ANM M+F != Total');
  assert.equal(grand[9] + grand[10], grand[11], 'Grand ASHA M+F != Total');
  assert.equal(grand[0] + grand[3] + grand[6] + grand[9], grand[12], 'Grand Male categories != Grand Male');
  assert.equal(grand[1] + grand[4] + grand[7] + grand[10], grand[13], 'Grand Female categories != Grand Female');
  assert.equal(grand[2] + grand[5] + grand[8] + grand[11], grand[14], 'Grand Total categories != Overall Grand Total');
  assert.equal(grand[12] + grand[13], grand[14], 'Grand Male + Female != Overall Grand Total');

  // Section 10.1 columns are: Female(D6), Male(D5), Total(D7)
  const s101m = html.match(/प्रत्यक्ष सर्वेक्षण[\s\S]*?गोळा केलेले रक्त नमुणे<\/td>([\s\S]*?)<\/tr>/);
  assert.ok(s101m, 'Missing Section 10.1 active surveillance row');
  const s101 = [...s101m[1].matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)].map(m => parseInt(m[1].replace(/<[^>]+>/g, '').trim(), 10));
  assert.equal(grand[13], s101[0], 'Grand Female must equal Section 10.1 Female (D6)');
  assert.equal(grand[12], s101[1], 'Grand Male must equal Section 10.1 Male (D5)');
  assert.equal(grand[14], s101[2], 'Grand Total must equal Section 10.1 Total (D7)');

  // Section 10.2 category totals
  const sec102 = html.match(/१०\.२ सर्वेक्षण[\s\S]*?<\/table>/)?.[0] || '';
  const mpw1_102 = parseInt(sec102.match(/आरोग्य सेवक<\/td>\s*<td>पहिला<\/td>\s*<td><b>(\d+)<\/b>/)[1], 10);
  const mpw2_102 = parseInt(sec102.match(/<td>दुसरा<\/td>\s*<td><b>(\d+)<\/b>/)[1], 10);
  const anm_102 = parseInt(sec102.match(/आरोग्य सेविका<\/td>\s*<td><b>(\d+)<\/b>/)[1], 10);
  const asha_102 = parseInt(sec102.match(/आशा रक्त नमुने<\/td>\s*<td><b>(\d+)<\/b>/)[1], 10);

  assert.equal(mpw1_102, grand[2], 'Section 10.2 MPW FN1 must match Section 1 MPW FN1 total');
  assert.equal(mpw2_102, grand[5], 'Section 10.2 MPW FN2 must match Section 1 MPW FN2 total');
  assert.equal(anm_102, grand[8], 'Section 10.2 ANM must match Section 1 ANM total');
  assert.equal(asha_102, grand[11], 'Section 10.2 ASHA must match Section 1 ASHA total');

  return { rows, grand };
}

function withStoreSnapshot(snapshot, fn) {
  const keys = ['bsDataEntry', 'villageDetails', 'masterData', 'monthMaster', 'dengueChikungunyaEntries'];
  const backup = {};
  for (const k of keys) {
    backup[k] = store[k].slice();
    store[k].splice(0, store[k].length, ...(snapshot[k] || []));
  }
  try {
    return fn();
  } finally {
    for (const k of keys) {
      store[k].splice(0, store[k].length, ...backup[k]);
    }
  }
}

test('Monthly report village totals, cross-sections, and client/server parity pass for all 2025 & 2026 months', () => {
  const db = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'db.json'), 'utf8'));
  const monthNames2025 = [
    'जानेवारी', 'फेब्रुवारी', 'मार्च', 'एप्रिल', 'मे', 'जून',
    'जुलै', 'ऑगस्ट', 'सप्टेंबर', 'ऑक्टोबर', 'नोव्हेंबर', 'डिसेंबर'
  ].map(m => `${m} २०२५`);
  const monthNames = [...monthNames2025, ...(db.monthMaster || []).map(m => m.name)];

  withStoreSnapshot(db, () => {
    for (const mName of monthNames) {
      const sRes = generateMonthlyReportWebApp(mName);
      assert.equal(sRes.success, true, `Server failed for ${mName}: ${sRes.message}`);
      const sHtml = store.generatedReports.get(sRes.url.split('/').pop());
      assert.ok(sHtml, `Server HTML missing for ${mName}`);

      const cRes = generateIndexMonthlyHtml(mName, db);
      assert.equal(cRes.success, true, `Client failed for ${mName}: ${cRes.message}`);

      const sMetrics = parseReportMetrics(sHtml);
      const cMetrics = parseReportMetrics(cRes.html);

      assert.equal(sMetrics.rows.length, cMetrics.rows.length, `${mName}: Row count mismatch between server and client`);
      assert.deepEqual(sMetrics.grand, cMetrics.grand, `${mName}: Grand Total mismatch between server and client`);

      const fRes = generateFormMonthlyHtml(mName, db);
      if (fRes.success) {
        const fMetrics = parseReportMetrics(fRes.html);
        assert.equal(cMetrics.rows.length, fMetrics.rows.length, `${mName}: Form.html row count mismatch`);
        assert.deepEqual(cMetrics.grand, fMetrics.grand, `${mName}: Form.html Grand Total mismatch`);
      }
    }
  });
});

test('Monthly report handles mixed unlinked entries, duplicate village names across subcenters, and DD-MM-YYYY MPW dates cleanly', () => {
  const synthMonthMaster = StaticClientHelpers.createDefaultMonthMaster2026();
  const synthMasterData = [
    { upkendra: 'उपकेंद्र अ', employeeName: 'श्री एमपीडब्ल्यू अ', designation: 'आरोग्य सेवक', bsCode: '54S1', villageList: ['समानगाव', 'गाव एक', 'गाव दोन'] },
    { upkendra: 'उपकेंद्र ब', employeeName: 'श्रीमती एएनएम ब', designation: 'आरोग्य सेविका', bsCode: '54F2', villageList: ['समानगाव'] },
    { upkendra: 'उपकेंद्र अ', employeeName: 'श्रीमती आशा अ', designation: 'आशा', bsCode: '54V1', villageList: ['गाव एक'] }
  ];
  // 1) Unlinked MPW entry with odd total (7) across 3 villages & DD-MM-YYYY FN1 ('05-06-2026')
  // 2) Linked MPW entry in FN2 with DD-MM-YYYY ('18-06-2026')
  // 3) Linked ANM entry in subcenter 'उपकेंद्र ब' for 'समानगाव' (same village name as in 'उपकेंद्र अ')
  // 4) Unlinked ASHA entry with odd total (3)
  const synthBsDataEntry = [
    ['BS_20260605_54S1_1', '05-06-2026', 'उपकेंद्र अ', 'श्री एमपीडब्ल्यू अ', 'आरोग्य सेवक', '54S1', 'B1', 1, 7, 7],
    ['BS_20260618_54S1_2', '18-06-2026', 'उपकेंद्र अ', 'श्री एमपीडब्ल्यू अ', 'आरोग्य सेवक', '54S1', 'B2', 1, 5, 5],
    ['BS_20260620_54F2_3', '20-06-2026', 'उपकेंद्र ब', 'श्रीमती एएनएम ब', 'आरोग्य सेविका', '54F2', 'B3', 1, 6, 6],
    ['BS_20260622_54V1_4', '22-06-2026', 'उपकेंद्र अ', 'श्रीमती आशा अ', 'आशा', '54V1', 'B4', 1, 3, 3]
  ];
  const synthVillageDetails = [
    ['BS_20260618_54S1_2', 'श्री एमपीडब्ल्यू अ', '18-06-2026', 'समानगाव', 2, 1, 1, 'उपकेंद्र अ'],
    ['BS_20260618_54S1_2', 'श्री एमपीडब्ल्यू अ', '18-06-2026', 'गाव एक', 3, 2, 1, 'उपकेंद्र अ'],
    ['BS_20260620_54F2_3', 'श्रीमती एएनएम ब', '20-06-2026', 'समानगाव', 6, 2, 4, 'उपकेंद्र ब']
  ];

  const synthDb = {
    monthMaster: synthMonthMaster,
    masterData: synthMasterData,
    bsDataEntry: synthBsDataEntry,
    villageDetails: synthVillageDetails,
    dengueChikungunyaEntries: []
  };

  withStoreSnapshot(synthDb, () => {
    const sRes = generateMonthlyReportWebApp('जून २०२६');
    assert.equal(sRes.success, true);
    const sHtml = store.generatedReports.get(sRes.url.split('/').pop());
    const cRes = generateIndexMonthlyHtml('जून २०२६', synthDb);
    assert.equal(cRes.success, true);

    const sM = parseReportMetrics(sHtml);
    const cM = parseReportMetrics(cRes.html);

    assert.equal(sM.rows.length, 4, 'Should keep separate rows for duplicate village names across two subcenters');
    assert.deepEqual(sM.grand, cM.grand);

    // MPW FN1=7 (M: floor(7*0.52)=3, F: 4), MPW FN2=5 (M: 1+2=3, F: 2), ANM=6 (M: 2, F: 4), ASHA=3 (M: floor(3*0.52)=1, F: 2)
    assert.deepEqual(sM.grand, [
      3, 4, 7,
      3, 2, 5,
      2, 4, 6,
      1, 2, 3,
      9, 12, 21
    ]);

    const rowUpkA_Same = sM.rows.find(r => r.upk === 'उपकेंद्र अ' && r.village === 'समानगाव');
    const rowUpkB_Same = sM.rows.find(r => r.upk === 'उपकेंद्र ब' && r.village === 'समानगाव');
    assert.ok(rowUpkA_Same && rowUpkB_Same, 'Both subcenter rows for समानगाव must exist');
    assert.equal(rowUpkA_Same.nums[8], 0, 'उपकेंद्र अ ANM count must stay 0');
    assert.equal(rowUpkB_Same.nums[8], 6, 'उपकेंद्र ब ANM count must stay isolated on उपकेंद्र ब row');
  });
});
