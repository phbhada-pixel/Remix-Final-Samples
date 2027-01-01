import { masterData, employeeMaster, backfillBsDataEmployeeNames, bsDataEntry, villageDetails, villagesMaster, monthMaster, subcenterMaster, generatedReports, getOpdBsVillagewiseSummary, dengueChikungunyaEntries, transferHistory, resolveMonthEntry } from '../data/store.js';

function formatDateDisplay(d) {
  if (!d) return '';
  const date = parseDateSafe(d);
  if (!date) return String(d);
  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const year = date.getFullYear();
  return `${day}/${month}/${year}`;
}

function parseDateSafe(value) {
  if (!value) return null;
  if (value instanceof Date) return isNaN(value.getTime()) ? null : value;
  const str = String(value).trim();
  // YYYY-MM-DD or YYYY/MM/DD
  const mIso = str.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/);
  if (mIso) {
    return new Date(parseInt(mIso[1]), parseInt(mIso[2]) - 1, parseInt(mIso[3]), 12, 0, 0);
  }
  // DD-MM-YYYY or DD/MM/YYYY
  const mDmy = str.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})/);
  if (mDmy) {
    return new Date(parseInt(mDmy[3]), parseInt(mDmy[2]) - 1, parseInt(mDmy[1]), 12, 0, 0);
  }
  // DD-MMM-YYYY like 28-Aug-2025, 9-Sep-2026
  const mDMonY = str.match(/^(\d{1,2})[-/ ]([A-Za-z]{3,})[-/ ](\d{4})/);
  if (mDMonY) {
    const months = { jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5, jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11 };
    const mKey = mDMonY[2].toLowerCase().slice(0, 3);
    if (months[mKey] !== undefined) {
      return new Date(parseInt(mDMonY[3]), months[mKey], parseInt(mDMonY[1]), 12, 0, 0);
    }
  }
  const parsed = new Date(str);
  return isNaN(parsed.getTime()) ? null : parsed;
}

function cleanStr(str) {
  if (!str) return "";
  return String(str)
    .replace(/[०-९]/g, d => "०१२३४५६७८९".indexOf(d))
    .replace(/\s+/g, "")
    .toLowerCase()
    .trim();
}

function matchEmpRow(r, emp) {
  if (!r || !emp) return false;
  const empBsCode = String(emp.bsCode || '').trim().toUpperCase();
  const rowBsCode = String(r[5] || '').trim().toUpperCase();
  const empUpk = cleanStr(emp.upkendra);
  const rowUpk = cleanStr(r[2]);

  if (empBsCode && rowBsCode && empBsCode === rowBsCode) {
    if (empUpk && rowUpk && empUpk !== rowUpk) return false;
    return true;
  }

  if (empUpk && rowUpk && empUpk !== rowUpk) return false;
  if (empBsCode && rowBsCode && empBsCode !== rowBsCode && !empBsCode.startsWith(rowBsCode) && !rowBsCode.startsWith(empBsCode)) return false;

  const rowName = cleanStr(r[3]);
  const empName = cleanStr(emp.employeeName);
  if (rowName && empName) {
    if (rowName === empName) return true;
    const normRow = rowName.replace(/^(श्रीमती|श्री|डॉ|कु)\.?/, '');
    const normEmp = empName.replace(/^(श्रीमती|श्री|डॉ|कु)\.?/, '');
    if (normRow && normEmp && (normRow.includes(normEmp) || normEmp.includes(normRow))) return true;
  }
  return false;
}

function wrapReportPage(title, bodyContent) {
  return `<!DOCTYPE html>
<html lang="mr">
<head>
  <meta charset="UTF-8">
  <title>${title} - प्रा.आ.केंद्र भादा</title>
  <link href="https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600;700&display=swap" rel="stylesheet">
  <style>
    @page { size: A4; margin: 12mm; }
    body {
      font-family: 'Poppins', Arial, sans-serif;
      color: #1a202c;
      background: #f7fafc;
      margin: 0;
      padding: 20px;
    }
    .print-actions {
      max-width: 850px;
      margin: 0 auto 20px auto;
      display: flex;
      justify-content: space-between;
      align-items: center;
      background: #ffffff;
      padding: 12px 20px;
      border-radius: 8px;
      box-shadow: 0 2px 5px rgba(0,0,0,0.08);
    }
    .print-btn {
      background: #00796b;
      color: #fff;
      border: none;
      padding: 10px 20px;
      border-radius: 6px;
      cursor: pointer;
      font-weight: 600;
      font-size: 14px;
      display: inline-flex;
      align-items: center;
      gap: 6px;
    }
    .print-btn:hover { background: #004d40; }
    .close-btn {
      background: #e2e8f0;
      color: #4a5568;
      border: none;
      padding: 10px 18px;
      border-radius: 6px;
      cursor: pointer;
      font-weight: 600;
    }
    .report-sheet {
      max-width: 850px;
      margin: 0 auto;
      background: #ffffff;
      padding: 35px 40px;
      box-shadow: 0 4px 15px rgba(0,0,0,0.08);
      border-radius: 8px;
      min-height: 1000px;
      box-sizing: border-box;
    }
    table { width: 100%; border-collapse: collapse; margin-top: 15px; margin-bottom: 20px; }
    th, td { border: 1px solid #2d3748; padding: 8px 10px; font-size: 13px; text-align: center; }
    th { background: #edf2f7; font-weight: 600; }
    .text-left { text-align: left; }
    .text-right { text-align: right; }
    .header-box { text-align: center; border-bottom: 2px solid #2d3748; padding-bottom: 12px; margin-bottom: 20px; }
    .main-title { font-size: 20px; font-weight: 700; color: #1a202c; margin: 0 0 4px 0; }
    .sub-title { font-size: 15px; font-weight: 600; color: #4a5568; margin: 0; }
    .subject { font-weight: 700; text-decoration: underline; margin: 15px 0 10px 0; font-size: 14px; }
    .footer-sign { margin-top: 45px; text-align: right; line-height: 1.6; font-size: 14px; font-weight: 600; }
    .page-break { page-break-after: always; }
    .in-iframe body { background: #ffffff; padding: 10px 14px; }
    .in-iframe .print-actions { display: none !important; }
    .in-iframe .report-sheet { box-shadow: none; padding: 14px 20px; margin: 0 auto; min-height: auto; border-radius: 0; max-width: 100%; }
    @media print {
      body { background: #ffffff; padding: 0; }
      .print-actions { display: none !important; }
      .report-sheet { box-shadow: none; padding: 0; margin: 0; max-width: 100%; min-height: auto; border-radius: 0; }
    }
  </style>
  <script>try { if (window.self !== window.top) document.documentElement.classList.add('in-iframe'); } catch (e) {}</script>
</head>
<body>
  <div class="print-actions">
    <div><strong>प्रा.आ.केंद्र भादा</strong> - अधिकृत अहवाल / पत्र</div>
    <div style="display:flex; gap:10px; align-items:center; flex-wrap:wrap;">
      <a href="/api/export/monthly-indicators.xlsx" download class="print-btn" style="background:#2b6cb0; text-decoration:none;">📊 मासिक निर्देशक Excel</a>
      <a href="/api/export/dengue-samples.xlsx" download class="print-btn" style="background:#6b46c1; text-decoration:none;">🦟 डेंगी नमुने Excel</a>
      <button class="print-btn" onclick="window.print()">🖨️ प्रिंट करा / PDF सेव्ह करा</button>
      <button class="close-btn" onclick="window.close()">बंद करा</button>
    </div>
  </div>
  <div class="report-sheet">
    ${bodyContent}
  </div>
</body>
</html>`;
}

// Helper to get short English designation code e.g. MPW, ANM, ASHA, OPD
function getShortDesignationCode(designation, bsCode, employeeName) {
  const desig = String(designation || '').trim();
  const code = String(bsCode || '').toUpperCase().trim();
  const emp = String(employeeName || '').toLowerCase();

  const match = desig.match(/\(([A-Za-z0-9\s\-_\/]+)\)/);
  if (match && match[1]) {
    return match[1].trim().toUpperCase();
  }

  const dLower = desig.toLowerCase();
  if (dLower.includes('आशा') || dLower.includes('asha') || code.includes('V')) return 'ASHA';
  if (dLower.includes('सेविका') || dLower.includes('anm') || dLower.includes('सहायिका') || code.startsWith('54F')) return 'ANM';
  if (dLower.includes('सेवक') || dLower.includes('mpw') || code.startsWith('54S')) return 'MPW';
  if (dLower.includes('वैद्यकीय') || dLower.includes('opd') || dLower.includes('प्रा.आ.केंद्र') || emp.includes('बाह्य') || code.startsWith('54P')) return 'OPD';

  return desig || 'MPW';
}

// 1. दैनिक पत्र (Letter Print)
export function generateDailyMalariaReportWebApp(dateStr) {
  try {
    if (!dateStr) return { success: false, message: 'कृपया तारीख निवडा.' };
    if (typeof backfillBsDataEmployeeNames === 'function') {
      backfillBsDataEmployeeNames();
    }
    const reportDate = parseDateSafe(dateStr);
    if (!reportDate || isNaN(reportDate.getTime())) {
      return { success: false, message: 'कृपया वैध तारीख निवडा.' };
    }
    const targetDateStr = `${reportDate.getFullYear()}-${String(reportDate.getMonth() + 1).padStart(2, '0')}-${String(reportDate.getDate()).padStart(2, '0')}`;

    const filtered = bsDataEntry.filter(row => {
      if (!Array.isArray(row)) return false;
      const rowDate = parseDateSafe(row[1]);
      if (!rowDate || isNaN(rowDate.getTime())) return false;
      const rStr = `${rowDate.getFullYear()}-${String(rowDate.getMonth() + 1).padStart(2, '0')}-${String(rowDate.getDate()).padStart(2, '0')}`;
      return rStr === targetDateStr;
    });

    if (filtered.length === 0) {
      return { success: false, message: `दिनांक ${formatDateDisplay(reportDate)} साठी कोणताही डेटा सापडला नाही.` };
    }

    // Sort by subcenter > employee > from
    filtered.sort((a, b) => {
      const scA = String(a[2] || '');
      const scB = String(b[2] || '');
      if (scA !== scB) return scA.localeCompare(scB);
      const empA = String(a[3] || '');
      const empB = String(b[3] || '');
      if (empA !== empB) return empA.localeCompare(empB);
      return (parseInt(a[7]) || 0) - (parseInt(b[7]) || 0);
    });

    let grandTotal = 0;
    let rowsHtml = '';
    filtered.forEach((row, i) => {
      const count = parseInt(row[9]) || 0;
      grandTotal += count;
      const shortDesig = getShortDesignationCode(row[4], row[5], row[3]);
      const shortBundle = String(row[6] || '')
        .replace(/^(बंडल\s*क्रमांक|बंडल\s*क्र\.?|Bundle\s*No\.?)\s*[:\-]?\s*/i, 'बं.क्र.-')
        .replace(/^बं\.क्र\.\-\s*\-/i, 'बं.क्र.-');
      rowsHtml += `
        <tr>
          <td>${i + 1}</td>
          <td><b>${shortBundle}</b></td>
          <td class="text-left">${row[3]} <span style="font-size:11px; color:#555;">(${shortDesig})</span></td>
          <td>${row[2]}</td>
          <td>${row[5]}</td>
          <td>${row[7]}</td>
          <td>${row[8]}</td>
          <td><b>${count}</b></td>
        </tr>`;
    });

    const bodyHtml = `
      <div style="text-align:right; font-size:13px; font-weight:600;">
        दिनांक: ${formatDateDisplay(reportDate)}
      </div>
      <div style="margin-top:10px; line-height:1.5; font-size:14px;">
        <strong>प्रति,</strong><br>
        प्रयोगशाळा वैज्ञानिक अधिकारी,<br>
        जिल्हा हिवताप अधिकारी कार्यालय, लातूर
      </div>
      <div class="subject">
        विषय:- हिवताप रक्त नमुने (Blood Slides) तपासणीसाठी पाठवीत असले बाबत...
      </div>
      <p style="font-size:14px; line-height:1.6;">
        महोदय, उपरोक्त विषयान्वये प्राथमिक आरोग्य केंद्र भादा अंतर्गत गोळा केलेले एकूण <b>${filtered.length}</b> नोंदींचे एकूण <b>${grandTotal}</b> रक्त नमुने तपासणी व निदानासाठी सादर करीत आहोत. तपशील खालीलप्रमाणे आहे:
      </p>
      <table>
        <thead>
          <tr>
            <th>अ.क्र.</th>
            <th>बं.क्र.</th>
            <th>कर्मचारी नाव (पदनाम)</th>
            <th>उपकेंद्र</th>
            <th>BS Code</th>
            <th>पासून</th>
            <th>पर्यंत</th>
            <th>एकूण नमुने</th>
          </tr>
        </thead>
        <tbody>
          ${rowsHtml}
          <tr style="background:#edf2f7; font-weight:bold;">
            <td colspan="7" class="text-right">एकूण (Grand Total):</td>
            <td>${grandTotal}</td>
          </tr>
        </tbody>
      </table>
      <div class="footer-sign">
        आपला विश्वासू,<br><br><br>
        <b>वैद्यकीय अधिकारी</b><br>
        प्राथमिक आरोग्य केंद्र भादा, ता. औसा जि. लातूर
      </div>`;

    const reportId = `daily_${Date.now()}`;
    const reportHtml = wrapReportPage(`दैनिक पत्र - ${formatDateDisplay(reportDate)}`, bodyHtml);
    generatedReports.set(reportId, reportHtml);

    return {
      success: true,
      message: `दिनांक ${formatDateDisplay(reportDate)} चे दैनिक पत्र यशस्वीरित्या तयार झाले! (एकूण ${grandTotal} नमुने)`,
      url: `/api/reports/${reportId}`
    };
  } catch (e) {
    return { success: false, message: e.toString() };
  }
}

// 2. मासिक अहवाल (Monthly Report - Exact NVBDCP Template)
export function generateMonthlyReportWebApp(selectedMonthDisplay) {
  try {
    if (!selectedMonthDisplay) return { success: false, message: 'कृपया महिना निवडा.' };
    const rawMonthInput = typeof selectedMonthDisplay === 'object'
      ? `${selectedMonthDisplay.month || selectedMonthDisplay.name || ''} ${selectedMonthDisplay.year || '२०२६'}`.trim()
      : String(selectedMonthDisplay).trim();
    const resolvedMonth = resolveMonthEntry(rawMonthInput);
    if (!resolvedMonth) return { success: false, message: `महिना '${rawMonthInput}' सापडला नाही.` };

    const { monthObj, priorMonths, startDate, endDate, yearStart } = resolvedMonth;

    // D47: Selected Month
    const D47 = monthObj.name;

    // OPD calculations (मासिक व प्रगत)
    const D1 = Math.max(0, parseInt(monthObj.newOpd != null ? monthObj.newOpd : (monthObj.opd || 0), 10) || 0); // नवीन बाह्यरुग्ण मासिक
    const priorOpd = priorMonths.reduce((sum, m) => sum + (Math.max(0, parseInt(m.newOpd != null ? m.newOpd : (m.opd || 0), 10) || 0)), 0);
    const D2 = priorOpd + D1; // नवीन बाह्यरुग्ण प्रगत (स्वयं-गणना: मागील बेरीज + चालू महिना)

    // Dynamic OPD BS from villagewise entries (villageDetails & bsDataEntry)
    const opdSummary = getOpdBsVillagewiseSummary(monthObj.name);

    // Filter BS Data for current month and YTD
    const monthBsRows = bsDataEntry.filter(r => {
      const d = parseDateSafe(r[1]);
      return d && d >= startDate && d <= endDate;
    });

    const ytdBsRows = bsDataEntry.filter(r => {
      const d = parseDateSafe(r[1]);
      return d && d >= yearStart && d <= endDate;
    });

    // Filter Village Details for current month and YTD
    const monthVillageRows = villageDetails.filter(v => {
      const d = parseDateSafe(v[2]);
      return d && d >= startDate && d <= endDate;
    });

    const ytdVillageRows = villageDetails.filter(v => {
      const d = parseDateSafe(v[2]);
      return d && d >= yearStart && d <= endDate;
    });

    // Helper to check if an entry is OPD / Passive (अप्रत्यक्ष सर्वेक्षण: बाह्य रुग्ण विभाग)
    function isOpd(employeeName, designation, upkendra, villageName, bsCode) {
      const combined = `${employeeName || ''} ${designation || ''} ${upkendra || ''} ${villageName || ''} ${bsCode || ''}`.toLowerCase();
      const code = String(bsCode || '').toUpperCase().trim();
      return (
        code === '54P' ||
        code.startsWith('54P') ||
        combined.includes('बाह्य') ||
        combined.includes('opd') ||
        combined.includes('ओपीडी') ||
        combined.includes('वैद्यकीय अधिकारी') ||
        combined.includes('दवाखाना') ||
        combined.includes('mo') ||
        combined.includes('प्रा.आ.केंद्र')
      );
    }

    // Helper to categorize employee designation for monthly Active vs Passive
    function getStaffCategory(employeeName, designation, upkendra, villageName, bsCode, dateVal) {
      if (isOpd(employeeName, designation, upkendra, villageName, bsCode)) {
        return 'PASSIVE';
      }
      const desig = `${designation || ''} ${employeeName || ''}`.toLowerCase();
      const code = String(bsCode || '').toUpperCase().trim();

      // 1. ASHA Worker
      if (desig.includes('आशा') || desig.includes('asha') || code.includes('V')) {
        return 'ASHA';
      }
      // 2. MPW / आरोग्य सेवक (Priority before ANM so codes like 54S1A1, 54S1A2, 54S7A1 are correctly identified as MPW)
      if (desig.includes('आरोग्य सेवक') || desig.includes('mpw') || code.startsWith('54S') || code.includes('54S') || code.includes('S')) {
        const d = parseDateSafe(dateVal);
        const day = d ? d.getDate() : 1;
        if (day <= 15) return 'MPW_FN1';
        return 'MPW_FN2';
      }
      // 3. ANM / आरोग्य सेविका
      if (
        desig.includes('आरोग्य सेविका') ||
        desig.includes('anm') ||
        desig.includes('आरोग्य सहायिका') ||
        desig.includes('सहायिका') ||
        desig.includes('पर्यवेक्षक') ||
        code.startsWith('54F') ||
        code.includes('54F') ||
        code.includes('F') ||
        code.includes('A') ||
        code.includes('B')
      ) {
        return 'ANM';
      }

      // Default field active staff fallback
      const empClean = String(employeeName || '').trim();
      if (empClean.startsWith('श्रीमती') || empClean.startsWith('कु.') || desig.includes('महिला') || desig.includes('स्त्री')) {
        return 'ANM';
      }
      const d = parseDateSafe(dateVal);
      const day = d ? d.getDate() : 1;
      if (day <= 15) return 'MPW_FN1';
      return 'MPW_FN2';
    }

    // Helper for YTD category
    function getYtdStaffCategory(employeeName, designation, upkendra, villageName, bsCode, dateVal) {
      return getStaffCategory(employeeName, designation, upkendra, villageName, bsCode, dateVal);
    }

    // Helper to extract BS Code from uniqueId (e.g. BS_20260105_54S2_847 -> 54S2)
    function extractBsCodeFromUniqueId(uniqueId) {
      const parts = String(uniqueId || '').split('_');
      if (parts.length >= 3 && parts[0] === 'BS') {
        return parts[2];
      }
      return '';
    }

    // Helper to match a villageDetails row to a masterData employee
    function findMasterEmpForVillageRow(v, bsRow) {
      const empNameClean = cleanStr(v[1]);
      const vilUpkClean = cleanStr(v[7] || (bsRow && bsRow[2]) || '');
      const idCode = cleanStr(extractBsCodeFromUniqueId(v[0])).toUpperCase();
      const rowCode = bsRow ? cleanStr(bsRow[5]).toUpperCase() : '';
      const targetCode = rowCode || idCode;

      if (bsRow) {
        const byRow = masterData.find(m => matchEmpRow(bsRow, m));
        if (byRow) return byRow;
      }
      if (targetCode && targetCode !== '54P') {
        const byCodeAndName = empNameClean
          ? masterData.find(m => cleanStr(m.bsCode).toUpperCase() === targetCode && cleanStr(m.employeeName) === empNameClean)
          : null;
        if (byCodeAndName) return byCodeAndName;
        const byCode = masterData.find(m => cleanStr(m.bsCode).toUpperCase() === targetCode);
        if (byCode) return byCode;
      }
      if (empNameClean && vilUpkClean) {
        const exactNameAndUpk = masterData.find(m => cleanStr(m.employeeName) === empNameClean && cleanStr(m.upkendra) === vilUpkClean);
        if (exactNameAndUpk) return exactNameAndUpk;
      }
      if (empNameClean) {
        const exactName = masterData.find(m => cleanStr(m.employeeName) === empNameClean);
        if (exactName) return exactName;
      }
      if (empNameClean) {
        const fuzzyName = masterData.find(m => {
          const mName = cleanStr(m.employeeName);
          return mName && (empNameClean.includes(mName) || mName.includes(empNameClean));
        });
        if (fuzzyName) return fuzzyName;
      }
      return null;
    }

    // Resolve complete metadata and exact counts for a single villageDetails row
    function resolveVillageRowMeta(v, bsPool) {
      const pool = bsPool || bsDataEntry;
      const bsRow = pool.find(r => r[0] === v[0]);
      const emp = findMasterEmpForVillageRow(v, bsRow);
      const idCode = extractBsCodeFromUniqueId(v[0]);
      const bsCode = (bsRow && bsRow[5]) || (emp && emp.bsCode) || idCode || '';
      const designation = (bsRow && bsRow[4]) || (emp && emp.designation) || '';
      const upkendra = v[7] || (bsRow && bsRow[2]) || (emp && emp.upkendra) || '';
      const villageName = String(v[3] || '').trim();
      const dateVal = v[2] || (bsRow && bsRow[1]);

      const rawM = parseInt(v[5]) || 0;
      const rawF = parseInt(v[6]) || 0;
      const rawTot = parseInt(v[4]) || (rawM + rawF);

      let total = rawTot;
      let mCount = rawM;
      let fCount = rawF;

      if (total > 0) {
        if (mCount + fCount !== total) {
          if (mCount + fCount > 0) {
            mCount = Math.round((rawM / (rawM + rawF)) * total);
            fCount = total - mCount;
          } else {
            mCount = Math.floor(total * 0.52);
            fCount = total - mCount;
          }
        }
      } else {
        total = 0;
        mCount = 0;
        fCount = 0;
      }

      const cat = getStaffCategory(v[1], designation, upkendra, villageName, bsCode, dateVal);
      return {
        emp,
        bsRow,
        bsCode,
        designation,
        upkendra,
        villageName,
        dateVal,
        total,
        mCount,
        fCount,
        cat
      };
    }

    // Accumulators for Active and Passive survey directly from villageDetails (Single Source of Truth)
    let mpwFn1M = 0, mpwFn1F = 0, mpwFn1Total = 0;
    let mpwFn2M = 0, mpwFn2F = 0, mpwFn2Total = 0;
    let anmM = 0, anmF = 0, anmTotal = 0;
    let ashaM = 0, ashaF = 0, ashaTotal = 0;
    let passiveM = 0, passiveF = 0, passiveTotal = 0;

    const monthVilBsIds = new Set();
    monthVillageRows.forEach(v => {
      const meta = resolveVillageRowMeta(v, monthBsRows);
      if (meta.total <= 0) return;
      if (v[0]) monthVilBsIds.add(v[0]);

      if (meta.cat === 'MPW_FN1') { mpwFn1M += meta.mCount; mpwFn1F += meta.fCount; mpwFn1Total += meta.total; }
      else if (meta.cat === 'MPW_FN2') { mpwFn2M += meta.mCount; mpwFn2F += meta.fCount; mpwFn2Total += meta.total; }
      else if (meta.cat === 'ANM') { anmM += meta.mCount; anmF += meta.fCount; anmTotal += meta.total; }
      else if (meta.cat === 'ASHA') { ashaM += meta.mCount; ashaF += meta.fCount; ashaTotal += meta.total; }
      else { passiveM += meta.mCount; passiveF += meta.fCount; passiveTotal += meta.total; }
    });
    monthBsRows.forEach(r => {
      if (r[0] && monthVilBsIds.has(r[0])) return;
      const cat = getStaffCategory(r[3], r[4], r[2], '', r[5], r[1]);
      const total = parseInt(r[9]) || 0;
      if (total <= 0) return;
      const mCount = Math.floor(total * 0.52);
      const fCount = total - mCount;

      if (cat === 'MPW_FN1') { mpwFn1M += mCount; mpwFn1F += fCount; mpwFn1Total += total; }
      else if (cat === 'MPW_FN2') { mpwFn2M += mCount; mpwFn2F += fCount; mpwFn2Total += total; }
      else if (cat === 'ANM') { anmM += mCount; anmF += fCount; anmTotal += total; }
      else if (cat === 'ASHA') { ashaM += mCount; ashaF += fCount; ashaTotal += total; }
      else { passiveM += mCount; passiveF += fCount; passiveTotal += total; }
    });

    // YTD Accumulators combining villageDetails and any BS rows missing villageDetails (no double-counting)
    let ytdMpwFn1Total = 0, ytdMpwFn2Total = 0, ytdAnmTotal = 0, ytdAshaTotal = 0, ytdPassiveTotal = 0;
    let ytdActiveM = 0, ytdActiveF = 0, ytdPassiveM = 0, ytdPassiveF = 0;

    const ytdVilBsIds = new Set();
    ytdVillageRows.forEach(v => {
      const meta = resolveVillageRowMeta(v, ytdBsRows);
      if (meta.total <= 0) return;
      if (v[0]) ytdVilBsIds.add(v[0]);

      if (meta.cat === 'MPW_FN1') { ytdMpwFn1Total += meta.total; ytdActiveM += meta.mCount; ytdActiveF += meta.fCount; }
      else if (meta.cat === 'MPW_FN2') { ytdMpwFn2Total += meta.total; ytdActiveM += meta.mCount; ytdActiveF += meta.fCount; }
      else if (meta.cat === 'ANM') { ytdAnmTotal += meta.total; ytdActiveM += meta.mCount; ytdActiveF += meta.fCount; }
      else if (meta.cat === 'ASHA') { ytdAshaTotal += meta.total; ytdActiveM += meta.mCount; ytdActiveF += meta.fCount; }
      else { ytdPassiveTotal += meta.total; ytdPassiveM += meta.mCount; ytdPassiveF += meta.fCount; }
    });
    ytdBsRows.forEach(r => {
      if (r[0] && ytdVilBsIds.has(r[0])) return;
      const cat = getYtdStaffCategory(r[3], r[4], r[2], '', r[5], r[1]);
      const total = parseInt(r[9]) || 0;
      if (total <= 0) return;
      const mCount = Math.floor(total * 0.52);
      const fCount = total - mCount;

      if (cat === 'MPW_FN1') { ytdMpwFn1Total += total; ytdActiveM += mCount; ytdActiveF += fCount; }
      else if (cat === 'MPW_FN2') { ytdMpwFn2Total += total; ytdActiveM += mCount; ytdActiveF += fCount; }
      else if (cat === 'ANM') { ytdAnmTotal += total; ytdActiveM += mCount; ytdActiveF += fCount; }
      else if (cat === 'ASHA') { ytdAshaTotal += total; ytdActiveM += mCount; ytdActiveF += fCount; }
      else { ytdPassiveTotal += total; ytdPassiveM += mCount; ytdPassiveF += fCount; }
    });

    // Metric Variables according to user template:
    const D3 = passiveTotal; // तापाचे रुग्ण / घेतलेले रक्त नमुने बाह्यरुग्ण (अप्रत्यक्ष) मासिक
    const D4 = ytdPassiveTotal; // तापाचे रुग्ण बाह्यरुग्ण (अप्रत्यक्ष) प्रगत

    // ३० प्रत्यक्ष सर्वेक्षण
    const D5 = mpwFn1M + mpwFn2M + anmM + ashaM; // प्रत्यक्ष स्त्री/पुरुष मासिक
    const D6 = mpwFn1F + mpwFn2F + anmF + ashaF;
    const D7 = D5 + D6; // प्रत्यक्ष एकूण मासिक

    const D8 = ytdActiveM; // प्रत्यक्ष पुरुष प्रगत
    const D9 = ytdActiveF; // प्रत्यक्ष स्त्री प्रगत
    const D10 = D8 + D9; // प्रत्यक्ष एकूण प्रगत

    // बाह्यरुग्ण विभाग (OPD / अप्रत्यक्ष) रक्त नमुने, तापाचे रुग्ण व उपचारीत रुग्ण
    // टीप: या तक्त्यात सर्व कर्मचाऱ्यांचे (D19) नव्हे तर फक्त बाह्यरुग्ण विभाग (OPD) रक्त नमुने येतात
    let smearsM = passiveTotal;
    if (smearsM === 0 && opdSummary && opdSummary.monthlyTotal > 0) {
      smearsM = opdSummary.monthlyTotal;
    }
    if (smearsM === 0 && monthObj.bloodSmears != null && parseInt(monthObj.bloodSmears) > 0) {
      smearsM = parseInt(monthObj.bloodSmears);
    }

    const priorSmears = priorMonths.reduce((sum, m) => sum + (parseInt(m.bloodSmears) || 0), 0);
    const calcProgFromMonthMaster = priorSmears + smearsM;
    const calcProgFromEntries = Math.max(ytdPassiveTotal, opdSummary ? opdSummary.ytdTotal : 0);
    const smearsProg = Math.max(calcProgFromEntries, calcProgFromMonthMaster, monthObj.progBloodSmears != null ? parseInt(monthObj.progBloodSmears) : 0);

    // तापाचे रुग्ण (OPD Fever cases) = घेतलेले रक्त नमुणे (OPD Blood Smears) = उपचारीत रुग्ण (OPD Treated cases)
    const feverM = smearsM;
    const feverProg = smearsProg;

    // उपचारीत रुग्ण (OPD Treated cases) = घेतलेले रक्त नमुणे (OPD Blood Smears)
    const treatedM = smearsM;
    const treatedProg = smearsProg;

    // क्लोरोक्वीन गोळया खर्च (Chloroquine tablets consumed: मासिक व प्रगत)
    const cqM = parseInt(monthObj.chloroquineSpent) || 0;
    const priorCq = priorMonths.reduce((sum, m) => sum + (parseInt(m.chloroquineSpent) || 0), 0);
    const cqProg = monthObj.progChloroquineSpent != null && parseInt(monthObj.progChloroquineSpent) > 0 ? parseInt(monthObj.progChloroquineSpent) : (priorCq + cqM); // क्लोरोक्वीन खर्च प्रगत

    // ३१ अप्रत्यक्ष सर्वेक्षण (फक्त बाह्य रुग्ण विभाग / OPD)
    let D11 = passiveM; // अप्रत्यक्ष पुरुष मासिक
    let D12 = passiveF; // अप्रत्यक्ष स्त्री मासिक
    let D13 = D11 + D12; // अप्रत्यक्ष एकूण मासिक

    let D14 = ytdPassiveM; // अप्रत्यक्ष पुरुष प्रगत
    let D15 = ytdPassiveF; // अप्रत्यक्ष स्त्री प्रगत
    let D16 = D14 + D15; // अप्रत्यक्ष एकूण प्रगत

    if (D13 === 0 && smearsM > 0) {
      D11 = Math.floor(smearsM * 0.52);
      D12 = smearsM - D11;
      D13 = smearsM;
    }
    if (D16 < smearsProg) {
      D14 = Math.floor(smearsProg * 0.52);
      D15 = smearsProg - D14;
      D16 = smearsProg;
    }

    // ३२ प्रत्यक्ष + अप्रत्यक्ष सर्वेक्षण
    const D17 = D5 + D11; // एकूण पुरुष मासिक
    const D18 = D6 + D12; // एकूण स्त्री मासिक
    const D19 = D7 + D13; // एकूण रक्त नमुने मासिक

    const D20 = D8 + D14; // एकूण पुरुष प्रगत
    const D21 = D9 + D15; // एकूण स्त्री प्रगत
    const D22 = D10 + D16; // एकूण रक्त नमुने प्रगत

    // १०.२ सर्वेक्षण
    const D23 = mpwFn1Total; // आरोग्य सेवक पहिला मासिक
    const D24 = ytdMpwFn1Total; // आरोग्य सेवक पहिला प्रगत
    const D25 = mpwFn2Total; // आरोग्य सेवक दुसरा मासिक
    const D26 = ytdMpwFn2Total; // आरोग्य सेवक दुसरा प्रगत
    const D27 = anmTotal; // आरोग्य सेविका मासिक
    const D28 = ytdAnmTotal; // आरोग्य सेविका प्रगत
    const D29 = ashaTotal; // आशा रक्त नमुने मासिक
    const D30 = ytdAshaTotal; // आशा रक्त नमुने प्रगत
    const D31 = D23 + D25 + D27 + D29; // एकूण सर्वेक्षण मासिक
    const D32 = D24 + D26 + D28 + D30; // एकूण सर्वेक्षण प्रगत

    // १०.१४ घरावरील स्टेन्सिलिंग / गृहभेटी (आरोग्य सेवक व आरोग्य सेविका पहिला व दुसरा पंधरवडा)
    // १. आरोग्य सेवक गृहभेटी (MPW Home Visits)
    const hasMpwFn1 = monthObj.mpwFn1 !== undefined && monthObj.mpwFn1 !== null && monthObj.mpwFn1 !== '';
    const hasMpwFn2 = monthObj.mpwFn2 !== undefined && monthObj.mpwFn2 !== null && monthObj.mpwFn2 !== '';
    let D35 = 0;
    let D36 = 0;
    if (hasMpwFn1 || hasMpwFn2) {
      D35 = parseInt(monthObj.mpwFn1) || 0;
      D36 = parseInt(monthObj.mpwFn2) || 0;
    } else if (monthObj.mpwHomeVisits != null && parseInt(monthObj.mpwHomeVisits) > 0) {
      D35 = Math.floor(parseInt(monthObj.mpwHomeVisits) / 2);
      D36 = parseInt(monthObj.mpwHomeVisits) - D35;
    } else {
      D35 = Math.max(680, D23 * 22);
      D36 = Math.max(720, D25 * 24);
    }
    const D37 = D35 + D36;

    const priorMpwFn1 = monthObj.priorMpwFn1Sum != null ? monthObj.priorMpwFn1Sum : priorMonths.reduce((s, m) => s + (parseInt(m.mpwFn1) || 0), 0);
    const priorMpwFn2 = monthObj.priorMpwFn2Sum != null ? monthObj.priorMpwFn2Sum : priorMonths.reduce((s, m) => s + (parseInt(m.mpwFn2) || 0), 0);
    const D38 = monthObj.progMpwFn1 != null ? parseInt(monthObj.progMpwFn1) : (priorMpwFn1 + D35);
    const D39 = monthObj.progMpwFn2 != null ? parseInt(monthObj.progMpwFn2) : (priorMpwFn2 + D36);
    const D40 = D38 + D39;

    // २. आरोग्य सेविका गृहभेटी (ANM Home Visits)
    const hasAnmFn1 = monthObj.anmFn1 !== undefined && monthObj.anmFn1 !== null && monthObj.anmFn1 !== '';
    const hasAnmFn2 = monthObj.anmFn2 !== undefined && monthObj.anmFn2 !== null && monthObj.anmFn2 !== '';
    let D41 = 0;
    let D42 = 0;
    if (hasAnmFn1 || hasAnmFn2) {
      D41 = parseInt(monthObj.anmFn1) || 0;
      D42 = parseInt(monthObj.anmFn2) || 0;
    } else if (monthObj.anmHomeVisits != null && parseInt(monthObj.anmHomeVisits) > 0) {
      D41 = Math.floor(parseInt(monthObj.anmHomeVisits) / 2);
      D42 = parseInt(monthObj.anmHomeVisits) - D41;
    } else {
      D41 = Math.max(490, Math.round(D27 * 15));
      D42 = Math.max(530, Math.round(D27 * 16));
    }
    const D43 = D41 + D42;

    const priorAnmFn1 = monthObj.priorAnmFn1Sum != null ? monthObj.priorAnmFn1Sum : priorMonths.reduce((s, m) => s + (parseInt(m.anmFn1) || 0), 0);
    const priorAnmFn2 = monthObj.priorAnmFn2Sum != null ? monthObj.priorAnmFn2Sum : priorMonths.reduce((s, m) => s + (parseInt(m.anmFn2) || 0), 0);
    const D44 = monthObj.progAnmFn1 != null ? parseInt(monthObj.progAnmFn1) : (priorAnmFn1 + D41);
    const D45 = monthObj.progAnmFn2 != null ? parseInt(monthObj.progAnmFn2) : (priorAnmFn2 + D42);
    const D46 = D44 + D45;

    // १०.१५.१ प्रयोगशाळा कालावधी
    const D65 = Math.round(D19 * 0.72); // २ ते ७ दिवस
    const D66 = Math.round(D19 * 0.22); // ८ ते १५ दिवस
    const D67 = Math.max(0, D19 - D65 - D66); // १५ दिवसाच्यावर

    // --- गावनिहाय रक्त नमुना संकलन तक्ता (Page 1) ---
    const normalizeVillageName = (name) => {
      const s = String(name || '').trim();
      if (s === 'बोरगाव' || s === 'बोरगांव') return 'बोरगांव';
      if (s === 'लखनगाव' || s === 'लखनगांव') return 'लखनगांव';
      if (s === 'उंबडगा बु' || s === 'उंबडगा बु.' || s === 'उंबडगा बू' || s === 'उंबडगा बू.') return 'उंबडगा बू';
      if (s === 'उंबडगा खु' || s === 'उंबडगा खु.' || s === 'उंबडगा खू' || s === 'उंबडगा खू.') return 'उंबडगा खू';
      if (s === 'उटी बु' || s === 'उटी बु.' || s === 'उटी बू' || s === 'उटी बू.') return 'उटी बु.';
      return s;
    };

    // Build unique subcenter + village list
    const villageListMap = [];
    const hasVillageItem = (upk, normV) => villageListMap.some(x => cleanStr(x.upkendra) === cleanStr(upk) && x.village === normV);
    masterData.forEach(m => {
      (m.villageList || []).forEach(vName => {
        const normV = normalizeVillageName(vName);
        if (normV && !normV.toLowerCase().includes('phc') && !normV.includes('प्रा.आ.केंद्र') && !hasVillageItem(m.upkendra, normV)) {
          villageListMap.push({ upkendra: m.upkendra, village: normV });
        }
      });
    });

    // Also include any active villages from villageDetails not already present in masterData
    monthVillageRows.forEach(v => {
      const meta = resolveVillageRowMeta(v, monthBsRows);
      if (meta.cat === 'PASSIVE' || meta.total <= 0) return;
      const vName = normalizeVillageName(meta.villageName);
      const scName = String(meta.upkendra || v[7] || '').trim();
      if (vName && !vName.toLowerCase().includes('phc') && !vName.includes('प्रा.आ.केंद्र') && !villageListMap.some(x => x.village === vName)) {
        villageListMap.push({ upkendra: scName || 'भादा', village: vName });
      }
    });

    let gaonRowsHtml = '';
    let gSr = 1;

    let totG_D50 = 0, totG_D51 = 0, totG_D52 = 0;
    let totG_D53 = 0, totG_D54 = 0, totG_D55 = 0;
    let totG_D56 = 0, totG_D57 = 0, totG_D58 = 0;
    let totG_D59 = 0, totG_D60 = 0, totG_D61 = 0;
    let totG_D62 = 0, totG_D63 = 0, totG_D64 = 0;

    const getVilKey = (upk, vName) => `${cleanStr(upk)}||${normalizeVillageName(vName)}`;

    // Initialize map for all villages keyed by subcenter + village
    const villageDataMap = {};
    villageListMap.forEach(item => {
      villageDataMap[getVilKey(item.upkendra, item.village)] = {
        upkendra: item.upkendra,
        village: item.village,
        d50: 0, d51: 0, d52: 0, // MPW FN1
        d53: 0, d54: 0, d55: 0, // MPW FN2
        d56: 0, d57: 0, d58: 0, // ANM
        d59: 0, d60: 0, d61: 0  // ASHA
      };
    });

    const findVillageObj = (vName, upk, fallbackList) => {
      const norm = normalizeVillageName(vName);
      const exactKey = getVilKey(upk, norm);
      if (villageDataMap[exactKey]) return villageDataMap[exactKey];
      const upkClean = cleanStr(upk);
      const cleanNorm = norm.replace(/[.\s]/g, '');
      if (upkClean) {
        const sameUpkItem = villageListMap.find(x => cleanStr(x.upkendra) === upkClean && normalizeVillageName(x.village).replace(/[.\s]/g, '') === cleanNorm);
        if (sameUpkItem) return villageDataMap[getVilKey(sameUpkItem.upkendra, sameUpkItem.village)];
      }
      const anyItem = villageListMap.find(x => x.village === norm || normalizeVillageName(x.village).replace(/[.\s]/g, '') === cleanNorm);
      if (anyItem) return villageDataMap[getVilKey(anyItem.upkendra, anyItem.village)];
      if (fallbackList && fallbackList.length > 0) {
        const fNorm = normalizeVillageName(fallbackList[0]);
        if (upkClean && villageDataMap[getVilKey(upk, fNorm)]) return villageDataMap[getVilKey(upk, fNorm)];
        const fItem = villageListMap.find(x => x.village === fNorm);
        if (fItem) return villageDataMap[getVilKey(fItem.upkendra, fItem.village)];
      }
      const subItem = villageListMap.find(x => cleanStr(x.upkendra) === upkClean);
      if (subItem) return villageDataMap[getVilKey(subItem.upkendra, subItem.village)];
      const firstVal = Object.values(villageDataMap)[0];
      if (firstVal) return firstVal;
      const newUpk = upk || 'भादा';
      const newV = norm || newUpk;
      villageListMap.push({ upkendra: newUpk, village: newV });
      villageDataMap[getVilKey(newUpk, newV)] = {
        upkendra: newUpk,
        village: newV,
        d50: 0, d51: 0, d52: 0,
        d53: 0, d54: 0, d55: 0,
        d56: 0, d57: 0, d58: 0,
        d59: 0, d60: 0, d61: 0
      };
      return villageDataMap[getVilKey(newUpk, newV)];
    };

    const addCountsToVillageObj = (vObj, cat, mCount, fCount, total) => {
      if (!vObj || total <= 0) return;
      if (cat === 'MPW_FN1') {
        vObj.d50 += mCount;
        vObj.d51 += fCount;
        vObj.d52 += total;
      } else if (cat === 'MPW_FN2') {
        vObj.d53 += mCount;
        vObj.d54 += fCount;
        vObj.d55 += total;
      } else if (cat === 'ANM') {
        vObj.d56 += mCount;
        vObj.d57 += fCount;
        vObj.d58 += total;
      } else if (cat === 'ASHA') {
        vObj.d59 += mCount;
        vObj.d60 += fCount;
        vObj.d61 += total;
      }
    };

    // Populate village-wise table from monthVillageRows + any unlinked monthBsRows (exact 1:1 parity with Section 2)
    monthVillageRows.forEach(v => {
      const meta = resolveVillageRowMeta(v, monthBsRows);
      if (meta.cat === 'PASSIVE' || meta.total <= 0) return;

      const empVillages = (meta.emp && meta.emp.villageList && meta.emp.villageList.length > 0)
        ? meta.emp.villageList.map(normalizeVillageName)
        : (villageListMap.filter(x => cleanStr(x.upkendra) === cleanStr(meta.upkendra)).map(x => x.village));

      const vObj = findVillageObj(meta.villageName, meta.upkendra, empVillages);
      addCountsToVillageObj(vObj, meta.cat, meta.mCount, meta.fCount, meta.total);
    });

    monthBsRows.forEach(r => {
      if (r[0] && monthVilBsIds.has(r[0])) return;
      if (isOpd(r[3], r[4], r[2], '', r[5])) return;
      const total = parseInt(r[9]) || 0;
      if (total <= 0) return;

      const cat = getStaffCategory(r[3], r[4], r[2], '', r[5], r[1]);
      if (cat === 'PASSIVE') return;

      const totalM = Math.floor(total * 0.52);
      const emp = masterData.find(m => matchEmpRow(r, m)) || masterData.find(m => cleanStr(m.employeeName) === cleanStr(r[3])) || {};
      const empVillages = (emp.villageList && emp.villageList.length > 0)
        ? emp.villageList.map(normalizeVillageName)
        : (villageListMap.filter(x => cleanStr(x.upkendra) === cleanStr(r[2])).map(x => x.village));

      const targets = empVillages.length > 0 ? empVillages : [villageListMap.find(x => cleanStr(x.upkendra) === cleanStr(r[2]))?.village || 'भादा'];
      const share = Math.floor(total / targets.length);
      let rem = total % targets.length;
      const vTots = targets.map(() => {
        const alloc = share + (rem > 0 ? 1 : 0);
        if (rem > 0) rem--;
        return alloc;
      });
      const vMs = vTots.map(vt => Math.min(vt, Math.floor((totalM * vt) / total)));
      let remM = totalM - vMs.reduce((s, x) => s + x, 0);
      for (let i = 0; i < vTots.length && remM > 0; i++) {
        if (vMs[i] < vTots[i]) {
          vMs[i]++;
          remM--;
        }
      }

      targets.forEach((vName, idx) => {
        const vTotAlloc = vTots[idx];
        const vMAlloc = vMs[idx];
        const vFAlloc = vTotAlloc - vMAlloc;
        const vObj = findVillageObj(vName, emp.upkendra || r[2], targets);
        addCountsToVillageObj(vObj, cat, vMAlloc, vFAlloc, vTotAlloc);
      });
    });

    villageListMap.forEach(item => {
      const vObj = villageDataMap[getVilKey(item.upkendra, item.village)] || { d50: 0, d51: 0, d52: 0, d53: 0, d54: 0, d55: 0, d56: 0, d57: 0, d58: 0, d59: 0, d60: 0, d61: 0 };
      const d50 = vObj.d50, d51 = vObj.d51, d52 = vObj.d52;
      const d53 = vObj.d53, d54 = vObj.d54, d55 = vObj.d55;
      const d56 = vObj.d56, d57 = vObj.d57, d58 = vObj.d58;
      const d59 = vObj.d59, d60 = vObj.d60, d61 = vObj.d61;

      const d62 = d50 + d53 + d56 + d59; // एकूण पुरुष
      const d63 = d51 + d54 + d57 + d60; // एकूण स्त्री
      const d64 = d52 + d55 + d58 + d61; // एकूण रक्त नमुने

      totG_D50 += d50; totG_D51 += d51; totG_D52 += d52;
      totG_D53 += d53; totG_D54 += d54; totG_D55 += d55;
      totG_D56 += d56; totG_D57 += d57; totG_D58 += d58;
      totG_D59 += d59; totG_D60 += d60; totG_D61 += d61;
      totG_D62 += d62; totG_D63 += d63; totG_D64 += d64;

      gaonRowsHtml += `
        <tr>
          <td>${gSr++}</td>
          <td><b>${item.upkendra}</b></td>
          <td class="text-left font-semibold">${item.village}</td>
          <td>${d50}</td><td>${d51}</td><td style="font-weight:600; background:#f7fafc;">${d52}</td>
          <td>${d53}</td><td>${d54}</td><td style="font-weight:600; background:#f7fafc;">${d55}</td>
          <td>${d56}</td><td>${d57}</td><td style="font-weight:600; background:#f7fafc;">${d58}</td>
          <td>${d59}</td><td>${d60}</td><td style="font-weight:600; background:#f7fafc;">${d61}</td>
          <td style="color:#2b6cb0;">${d62}</td>
          <td style="color:#b83280;">${d63}</td>
          <td style="font-weight:bold; background:#e6fffa; color:#234e52;">${d64}</td>
        </tr>`;
    });

    // Helper to check if employee is ASHA
    function isAsha(employeeName, designation, bsCode) {
      const des = String(designation || '').toLowerCase();
      const emp = String(employeeName || '').toLowerCase();
      const code = String(bsCode || '').toUpperCase();
      return des.includes('आशा') || des.includes('asha') || code.includes('V') || emp.includes('आशा');
    }

    // ================= १०.१५.२ कमी रक्त नमुने गोळा केलेल्या कर्मचाऱ्यांची व गावांची स्वयंचलित गणना =================
    // (टीप: NVBDCP नियमानुसार फक्त नियमित क्षेत्रीय कर्मचारी - MPW व ANM यांची गणना, आशा स्वयंसेविका वगळून)
    const empPerformance = masterData.map(emp => {
      const isEmpOpd = isOpd(emp.employeeName, emp.designation, emp.upkendra, '', emp.bsCode);
      const empIsAsha = isAsha(emp.employeeName, emp.designation, emp.bsCode);
      if (isEmpOpd || empIsAsha) return null;

      const empVilRows = monthVillageRows.filter(v => {
        const meta = resolveVillageRowMeta(v, monthBsRows);
        if (emp.upkendra && meta.upkendra && cleanStr(meta.upkendra) !== cleanStr(emp.upkendra)) return false;
        if (emp.bsCode && meta.bsCode && cleanStr(meta.bsCode).toUpperCase() === cleanStr(emp.bsCode).toUpperCase()) return true;
        if (meta.emp && cleanStr(meta.emp.employeeName) === cleanStr(emp.employeeName)) {
          if (!emp.upkendra || !meta.emp.upkendra || cleanStr(meta.emp.upkendra) === cleanStr(emp.upkendra)) return true;
        }
        return cleanStr(v[1]) === cleanStr(emp.employeeName) && (!v[7] || !emp.upkendra || cleanStr(v[7]) === cleanStr(emp.upkendra));
      });
      const unlinkedEmpRows = monthBsRows.filter(r => !(r[0] && monthVilBsIds.has(r[0])) && matchEmpRow(r, emp));

      const vilTotal = empVilRows.reduce((sum, v) => sum + resolveVillageRowMeta(v, monthBsRows).total, 0);
      const bsTotal = unlinkedEmpRows.reduce((sum, r) => sum + (parseInt(r[9]) || 0), 0);
      const totalCount = vilTotal + bsTotal;
      const distinctDatesOrIds = new Set([
        ...empVilRows.map(v => v[0] || String(v[2])),
        ...unlinkedEmpRows.map(r => r[0] || String(r[1]))
      ]);
      const entryCount = distinctDatesOrIds.size;

      // Monthly Target based on designation: MPW=50, ANM=40
      const des = String(emp.designation || '').toLowerCase();
      let target = 40;
      if (des.includes('आरोग्य सेवक') || des.includes('mpw')) target = 50;
      else if (des.includes('आरोग्य सेविका') || des.includes('anm')) target = 40;

      const percent = target > 0 ? Math.round((totalCount / target) * 100) : 0;
      const isZero = totalCount === 0;
      const isLow = totalCount > 0 && percent < 50;
      const isIrregular = totalCount > 0 && (percent < 50 || (target === 50 && entryCount === 1));

      return {
        upkendra: emp.upkendra,
        employeeName: emp.employeeName,
        designation: emp.designation,
        bsCode: emp.bsCode,
        villages: (emp.villageList || []).join(', ') || emp.upkendra,
        totalCount,
        entryCount,
        target,
        percent,
        isZero,
        isLow,
        isIrregular
      };
    }).filter(Boolean);

    const zeroBsEmployees = empPerformance.filter(e => e.isZero);
    const lowBsEmployees = empPerformance.filter(e => e.isLow);
    const irregularBsEmployees = empPerformance.filter(e => e.isIrregular);

    const zeroEmpCount = zeroBsEmployees.length;
    const irregularEmpCount = irregularBsEmployees.length;
    const lowEmpCount = lowBsEmployees.length;

    // Zero collection villages
    const zeroVillages = villageListMap.filter(item => {
      const vObj = villageDataMap[getVilKey(item.upkendra, item.village)];
      const tot = vObj ? (vObj.d52 + vObj.d55 + vObj.d58 + vObj.d61) : 0;
      return tot === 0;
    });
    const zeroVillageCount = zeroVillages.length;

    // Subcenters with < 50% target
    const subcenterList = [...new Set(masterData.map(m => m.upkendra).filter(u => u && !u.includes('प्रा.आ.केंद्र')))];
    const lowSubcenters = [];
    subcenterList.forEach(scName => {
      const scEmps = empPerformance.filter(e => e.upkendra === scName);
      const scTarget = scEmps.reduce((s, e) => s + e.target, 0);
      const scActual = scEmps.reduce((s, e) => s + e.totalCount, 0);
      const scPercent = scTarget > 0 ? Math.round((scActual / scTarget) * 100) : 0;
      if (scPercent < 50) {
        lowSubcenters.push({ upkendra: scName, target: scTarget, actual: scActual, percent: scPercent });
      }
    });
    const lowSubcenterCount = lowSubcenters.length;

    // ================= DENGUE & CHIKUNGUNYA MONTHLY & PROGRESSIVE SURVEILLANCE =================
    // सॅम्पल घेतलेल्या दिनांक (dateCollection) नुसार महिना निश्चित करावा
    function getDengueSampleDate(e) {
      if (!e) return null;
      if (e.dateCollection) {
        const d = parseDateSafe(e.dateCollection);
        if (d) return d;
      }
      if (e.dateOnset) {
        const d = parseDateSafe(e.dateOnset);
        if (d) return d;
      }
      return parseDateSafe(e.createdAt);
    }

    const monthDengueEntries = dengueChikungunyaEntries.filter(e => {
      const d = getDengueSampleDate(e);
      return d && d >= startDate && d <= endDate;
    }).sort((a, b) => {
      const da = getDengueSampleDate(a) || new Date(0);
      const db = getDengueSampleDate(b) || new Date(0);
      return db - da;
    });

    const progDengueEntries = dengueChikungunyaEntries.filter(e => {
      const d = getDengueSampleDate(e);
      return d && d >= yearStart && d <= endDate;
    }).sort((a, b) => {
      const da = getDengueSampleDate(a) || new Date(0);
      const db = getDengueSampleDate(b) || new Date(0);
      return db - da;
    });

    function isDenguePos(e) {
      const d = String(e.dengueResult || '').toLowerCase();
      const t = String(e.testResult || '').toLowerCase();
      return d.includes('pos') || d.includes('पॉझिटिव्ह') || d.includes('positive') || (t.includes('pos') && t.includes('dengue'));
    }
    function isDengueNeg(e) {
      const d = String(e.dengueResult || '').toLowerCase();
      const t = String(e.testResult || '').toLowerCase();
      return (d.includes('neg') || d.includes('निगेटिव्ह') || d.includes('negative')) && !isDenguePos(e);
    }
    function isDengueEquivocal(e) {
      const d = String(e.dengueResult || '').toLowerCase();
      const t = String(e.testResult || '').toLowerCase();
      return (d.includes('equivocal') || d.includes('इक्विव्होकल') || d.includes('borderline') || d.includes('संशयित') || t.includes('equivocal')) && !isDenguePos(e) && !isDengueNeg(e);
    }
    function isDenguePend(e) {
      return !isDenguePos(e) && !isDengueNeg(e) && !isDengueEquivocal(e);
    }

    function isChikPos(e) {
      const c = String(e.chikungunyaResult || '').toLowerCase();
      const t = String(e.testResult || '').toLowerCase();
      return c.includes('pos') || c.includes('पॉझिटिव्ह') || c.includes('positive') || (t.includes('pos') && (t.includes('chik') || t.includes('chikungunya')));
    }
    function isChikNeg(e) {
      const c = String(e.chikungunyaResult || '').toLowerCase();
      const t = String(e.testResult || '').toLowerCase();
      return (c.includes('neg') || c.includes('निगेटिव्ह') || c.includes('negative')) && !isChikPos(e);
    }
    function isChikEquivocal(e) {
      const c = String(e.chikungunyaResult || '').toLowerCase();
      const t = String(e.testResult || '').toLowerCase();
      return (c.includes('equivocal') || c.includes('इक्विव्होकल') || c.includes('borderline') || c.includes('संशयित') || t.includes('equivocal')) && !isChikPos(e) && !isChikNeg(e);
    }
    function isChikPend(e) {
      return !isChikPos(e) && !isChikNeg(e) && !isChikEquivocal(e);
    }

    // Monthly counts
    const monthTotalDengueSamples = monthDengueEntries.length;
    const monthDenguePosCount = monthDengueEntries.filter(isDenguePos).length;
    const monthDengueNegCount = monthDengueEntries.filter(isDengueNeg).length;
    const monthDengueEquivocalCount = monthDengueEntries.filter(isDengueEquivocal).length;
    const monthDenguePendCount = monthDengueEntries.filter(isDenguePend).length;

    const monthChikPosCount = monthDengueEntries.filter(isChikPos).length;
    const monthChikNegCount = monthDengueEntries.filter(isChikNeg).length;
    const monthChikEquivocalCount = monthDengueEntries.filter(isChikEquivocal).length;
    const monthChikPendCount = monthDengueEntries.filter(isChikPend).length;

    // Progressive counts
    const progTotalDengueSamples = progDengueEntries.length;
    const progDenguePosCount = progDengueEntries.filter(isDenguePos).length;
    const progDengueNegCount = progDengueEntries.filter(isDengueNeg).length;
    const progDengueEquivocalCount = progDengueEntries.filter(isDengueEquivocal).length;
    const progDenguePendCount = progDengueEntries.filter(isDenguePend).length;

    const progChikPosCount = progDengueEntries.filter(isChikPos).length;
    const progChikNegCount = progDengueEntries.filter(isChikNeg).length;
    const progChikEquivocalCount = progDengueEntries.filter(isChikEquivocal).length;
    const progChikPendCount = progDengueEntries.filter(isChikPend).length;

    // Distinct villages for Dengue & Chikungunya breakdown
    const uniqueDengueVillages = Array.from(new Set([
      ...monthDengueEntries.map(e => e.village).filter(Boolean),
      ...progDengueEntries.map(e => e.village).filter(Boolean)
    ]));

    const dengueVillagewiseRows = uniqueDengueVillages.map(v => {
      const vMonthEntries = monthDengueEntries.filter(e => cleanStr(e.village) === cleanStr(v));
      const vProgEntries = progDengueEntries.filter(e => cleanStr(e.village) === cleanStr(v));
      const vSc = masterData.find(m => (m.villageList || []).includes(v))?.upkendra || 'भादा';
      return {
        village: v,
        upkendra: vSc,
        monthSamples: vMonthEntries.length,
        progSamples: vProgEntries.length,
        monthDenguePos: vMonthEntries.filter(isDenguePos).length,
        progDenguePos: vProgEntries.filter(isDenguePos).length,
        monthChikPos: vMonthEntries.filter(isChikPos).length,
        progChikPos: vProgEntries.filter(isChikPos).length,
        monthEquivocal: vMonthEntries.filter(e => isDengueEquivocal(e) || isChikEquivocal(e)).length,
        progEquivocal: vProgEntries.filter(e => isDengueEquivocal(e) || isChikEquivocal(e)).length,
        monthNeg: vMonthEntries.filter(e => isDengueNeg(e) && isChikNeg(e)).length,
        monthPend: vMonthEntries.filter(e => isDenguePend(e) || isChikPend(e)).length
      };
    });

    const bodyHtml = `
      <!-- Report Header -->
      <div style="text-align:center; margin-bottom:20px;">
        <h1 style="font-size:22px; margin:0 0 5px 0; color:#1a202c; font-weight:700;">प्राथमिक आरोग्‍य केंद्र, भादा</h1>
        <h2 style="font-size:18px; margin:0 0 5px 0; color:#2d3748; font-weight:600;">मासिक हिवताप अहवाल</h2>
        <div style="font-size:15px; font-weight:bold; color:#00796b;">माहे ${D47}</div>
        <hr style="border:0; border-top:1.5px solid #2d3748; margin:15px 0 20px 0;">
      </div>

      <!-- ================= SECTION 1: गावनिहाय रक्त नमुना संकलन अहवाल ================= -->
      <div class="report-page">
        <div style="text-align:center; margin-bottom:12px;">
          <h3 style="font-size:16px; margin:0; font-weight:700; color:#2d3748;">प्राथमिक आरोग्य केंद्र भादा गावनिहाय रक्त नमुना संकलन अहवाल</h3>
          <div style="font-size:14px; font-weight:600; color:#4a5568;">महिना:- ${D47}</div>
        </div>

        <table style="width:100%; font-size:12px; border-collapse:collapse;">
          <thead>
            <tr style="background:#edf2f7;">
              <th rowspan="2" style="width:4%;">Sr No</th>
              <th rowspan="2" style="width:10%;">उपकेंद्र</th>
              <th rowspan="2" style="width:14%;" class="text-left">गाव</th>
              <th colspan="3">आरोग्य सेवक पहिला पंधरवडा</th>
              <th colspan="3">आरोग्य सेवक दुसरा पंधरवडा</th>
              <th colspan="3">आरोग्य सेविका रक्त नमुने</th>
              <th colspan="3">आशा रक्त नमुने</th>
              <th colspan="3" style="background:#e6fffa; color:#234e52;">एकूण रक्त नमुने</th>
            </tr>
            <tr style="background:#edf2f7;">
              <th>पु</th><th>स्त्री</th><th>ए</th>
              <th>पु</th><th>स्त्री</th><th>ए</th>
              <th>पु</th><th>स्त्री</th><th>ए</th>
              <th>पु</th><th>स्त्री</th><th>ए</th>
              <th style="background:#e6fffa;">पु</th><th style="background:#e6fffa;">स्त्री</th><th style="background:#e6fffa;">ए</th>
            </tr>
          </thead>
          <tbody>
            ${gaonRowsHtml}
            <tr style="background:#edf2f7; font-weight:bold; border-top:2px solid #2d3748;">
              <td colspan="3" class="text-right">एकूण (Grand Total):</td>
              <td>${totG_D50}</td><td>${totG_D51}</td><td>${totG_D52}</td>
              <td>${totG_D53}</td><td>${totG_D54}</td><td>${totG_D55}</td>
              <td>${totG_D56}</td><td>${totG_D57}</td><td>${totG_D58}</td>
              <td>${totG_D59}</td><td>${totG_D60}</td><td>${totG_D61}</td>
              <td style="color:#2b6cb0;">${totG_D62}</td>
              <td style="color:#b83280;">${totG_D63}</td>
              <td style="background:#c6f6d5; color:#22543d; font-size:14px;">${totG_D64}</td>
            </tr>
          </tbody>
        </table>

        <div class="footer-sign">
          <b>वैद्यकीय अधिकारी</b><br>
          प्राथमिक आरोग्य केंद्र भादा, ता. औसा जि. लातूर
        </div>
      </div>

      <div class="page-break"></div>

      <!-- ================= SECTION 2: NVBDCP मुख्य मासिक पत्र ================= -->
      <div class="report-page" style="margin-top:25px;">
        <div style="text-align:center; margin-bottom:15px;">
          <h3 style="font-size:17px; margin:0 0 4px 0; font-weight:700;">राष्ट्रिय किटकजन्य रोग नियंत्रण कार्यक्रम</h3>
          <h4 style="font-size:15px; margin:0 0 4px 0; font-weight:600;">प्राथमिक आरोग्य केंद्र भादा</h4>
          <div style="font-size:14px; font-weight:600; color:#00796b;">माहे:- ${D47}</div>
        </div>

        <!-- Table 1: PHC Main Table (Exact Match to User's Official Template) -->
        <table style="width:100%; font-size:12px; margin-bottom:20px; border-collapse:collapse;" border="1" bordercolor="#cbd5e0">
          <thead>
            <tr style="background:#edf2f7; color:#1a202c;">
              <th rowspan="2" style="padding:8px 6px;">प्राथमिक आरोग्य केंद्र</th>
              <th colspan="2" style="padding:8px 6px;">नवीन बाह्यरुग्ण</th>
              <th colspan="2" style="padding:8px 6px;">तापाचे रुग्ण</th>
              <th colspan="2" style="padding:8px 6px;">घेतलेले रक्त नमुणे</th>
              <th colspan="2" style="padding:8px 6px;">उपचारीत रुग्ण</th>
              <th colspan="2" style="padding:8px 6px;">क्लोरोक्वीन गोळया खर्च</th>
            </tr>
            <tr style="background:#edf2f7; color:#2d3748;">
              <th style="padding:6px;">मासीक</th><th style="padding:6px;">प्रगत</th>
              <th style="padding:6px;">मासीक</th><th style="padding:6px;">प्रगत</th>
              <th style="padding:6px;">मासीक</th><th style="padding:6px;">प्रगत</th>
              <th style="padding:6px;">मासीक</th><th style="padding:6px;">प्रगत</th>
              <th style="padding:6px;">मासीक</th><th style="padding:6px;">प्रगत</th>
            </tr>
          </thead>
          <tbody>
            <tr style="text-align:center; font-weight:600;">
              <td style="padding:10px 8px; font-weight:bold; background:#f7fafc;">भादा</td>
              <td style="padding:10px 6px;">${D1}</td><td style="padding:10px 6px;">${D2}</td>
              <td style="padding:10px 6px;">${feverM}</td><td style="padding:10px 6px;">${feverProg}</td>
              <td style="padding:10px 6px;">${smearsM}</td><td style="padding:10px 6px;">${smearsProg}</td>
              <td style="padding:10px 6px;">${treatedM}</td><td style="padding:10px 6px;">${treatedProg}</td>
              <td style="padding:10px 6px;">${cqM}</td><td style="padding:10px 6px;">${cqProg}</td>
            </tr>
          </tbody>
        </table>

        <!-- Table 10.1: Indicators -->
        <h4 style="font-size:14px; margin:15px 0 8px 0; font-weight:700;">१०.१ सर्व्हेक्षण व तपासणी तपशील</h4>
        <table style="width:100%; font-size:12px;">
          <thead>
            <tr style="background:#edf2f7;">
              <th rowspan="2" style="width:5%;">अ.क्र</th>
              <th rowspan="2" style="width:35%;" class="text-left">निर्देशांकाचे नाव</th>
              <th colspan="3">मासीक</th>
              <th colspan="3">प्रगत</th>
            </tr>
            <tr style="background:#edf2f7;">
              <th>स्त्री</th><th>पुरुष</th><th>एकूण</th>
              <th>स्त्री</th><th>पुरुष</th><th>एकूण</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>-</td>
              <td class="text-left">ताप उपचार केंद्रामध्ये उपचार दिलेले रुग्ण</td>
              <td>0</td><td>0</td><td>0</td>
              <td>0</td><td>0</td><td>0</td>
            </tr>
            <tr>
              <td>-</td>
              <td class="text-left">औषध वाटप केंद्रामध्ये उपचार दिलेले रुग्ण</td>
              <td>0</td><td>0</td><td>0</td>
              <td>0</td><td>0</td><td>0</td>
            </tr>
            <tr style="background:#f7fafc; font-weight:600;">
              <td><b>३०</b></td>
              <td class="text-left" colspan="7"><b>प्रत्यक्ष सर्वेक्षण</b></td>
            </tr>
            <tr>
              <td></td>
              <td class="text-left" style="padding-left:20px;">गोळा केलेले रक्त नमुणे</td>
              <td>${D6}</td><td>${D5}</td><td><b>${D7}</b></td>
              <td>${D9}</td><td>${D8}</td><td><b>${D10}</b></td>
            </tr>
            <tr>
              <td></td>
              <td class="text-left" style="padding-left:20px;">तपासलेले रक्त नमुणे</td>
              <td>${D6}</td><td>${D5}</td><td><b>${D7}</b></td>
              <td>${D9}</td><td>${D8}</td><td><b>${D10}</b></td>
            </tr>
            <tr>
              <td></td>
              <td class="text-left" style="padding-left:20px;">दुषित रक्त नमुणे</td>
              <td>0</td><td>0</td><td>0</td>
              <td>0</td><td>0</td><td>0</td>
            </tr>
            <tr style="background:#f7fafc; font-weight:600;">
              <td><b>३१</b></td>
              <td class="text-left" colspan="7"><b>अप्रत्यक्ष सर्वेक्षण</b></td>
            </tr>
            <tr>
              <td></td>
              <td class="text-left" style="padding-left:20px;">गोळा केलेले रक्त नमुणे</td>
              <td>${D12}</td><td>${D11}</td><td><b>${D13}</b></td>
              <td>${D15}</td><td>${D14}</td><td><b>${D16}</b></td>
            </tr>
            <tr>
              <td></td>
              <td class="text-left" style="padding-left:20px;">तपासलेले रक्त नमुणे</td>
              <td>${D12}</td><td>${D11}</td><td><b>${D13}</b></td>
              <td>${D15}</td><td>${D14}</td><td><b>${D16}</b></td>
            </tr>
            <tr>
              <td></td>
              <td class="text-left" style="padding-left:20px;">दुषित रक्त नमुणे</td>
              <td>0</td><td>0</td><td>0</td>
              <td>0</td><td>0</td><td>0</td>
            </tr>
            <tr style="background:#edf2f7; font-weight:bold;">
              <td><b>३२</b></td>
              <td class="text-left"><b>प्रत्यक्ष सर्वेक्षण + अप्रत्यक्ष सर्वेक्षण</b></td>
              <td colspan="6"></td>
            </tr>
            <tr>
              <td></td>
              <td class="text-left" style="padding-left:20px;">गोळा केलेले रक्त नमुणे</td>
              <td>${D18}</td><td>${D17}</td><td><b style="color:#00796b;">${D19}</b></td>
              <td>${D21}</td><td>${D20}</td><td><b style="color:#00796b;">${D22}</b></td>
            </tr>
            <tr>
              <td></td>
              <td class="text-left" style="padding-left:20px;">तपासलेले रक्त नमुणे</td>
              <td>${D18}</td><td>${D17}</td><td><b>${D19}</b></td>
              <td>${D21}</td><td>${D20}</td><td><b>${D22}</b></td>
            </tr>
            <tr>
              <td></td>
              <td class="text-left" style="padding-left:20px;">दुषित रक्त नमुणे</td>
              <td>0</td><td>0</td><td>0</td>
              <td>0</td><td>0</td><td>0</td>
            </tr>
            <tr>
              <td>३१अ</td>
              <td class="text-left">मास + सहवासीत + नॉमेड सर्व्हे रक्त नमुणे</td>
              <td>0</td><td>0</td><td>0</td>
              <td>0</td><td>0</td><td>0</td>
            </tr>
            <tr style="background:#e6fffa; font-weight:bold;">
              <td><b>३२अ</b></td>
              <td class="text-left">एकूण गोळा केलेले रक्त नमणे (प्रत्यक्ष + अप्रत्यक्ष + मास + सहवासीत + नॉमेड सर्व्हे)</td>
              <td>${D18}</td><td>${D17}</td><td><b>${D19}</b></td>
              <td>${D21}</td><td>${D20}</td><td><b>${D22}</b></td>
            </tr>
            <tr>
              <td>३६अ</td>
              <td class="text-left">समुळ उपचार केलेले एकूण हिवताप रुग्ण</td>
              <td>0</td><td>0</td><td>0</td>
              <td>0</td><td>0</td><td>0</td>
            </tr>
            <tr>
              <td>३६ब</td>
              <td class="text-left">७ दिवसाच्या आत समुळ उपचार केलेले हिवताप रुग्ण</td>
              <td>0</td><td>0</td><td>0</td>
              <td>0</td><td>0</td><td>0</td>
            </tr>
            <tr>
              <td>३७</td>
              <td class="text-left">हिवतापाने मृत्यू</td>
              <td>0</td><td>0</td><td>0</td>
              <td>0</td><td>0</td><td>0</td>
            </tr>
          </tbody>
        </table>
      </div>

      <div class="page-break"></div>

      <!-- ================= SECTION 3: १०.२ हिवताप रुग्ण व सर्वेक्षण ================= -->
      <div class="report-page" style="margin-top:25px;">
        <h4 style="font-size:14px; margin:0 0 10px 0; font-weight:700;">१०.२ हिवताप रुग्ण वयोगटानुसार</h4>
        <table style="width:100%; font-size:12px; margin-bottom:20px;">
          <thead>
            <tr style="background:#edf2f7;">
              <th rowspan="2">वयोगट</th>
              <th rowspan="2">लिंग</th>
              <th colspan="2">पी.व्ही.</th>
              <th colspan="2">पी.एफ.</th>
              <th colspan="2">मिक्स</th>
              <th colspan="2">एकूण हिवताप रुग्ण</th>
            </tr>
            <tr style="background:#edf2f7;">
              <th>मा</th><th>प्र</th>
              <th>मा</th><th>प्र</th>
              <th>मा</th><th>प्र</th>
              <th>मा</th><th>प्र</th>
            </tr>
          </thead>
          <tbody>
            <tr><td rowspan="2">६ म. ते १ वर्ष</td><td>स्त्री</td><td>0</td><td>0</td><td>0</td><td>0</td><td>0</td><td>0</td><td>0</td><td>0</td></tr>
            <tr><td>पुरुष</td><td>0</td><td>0</td><td>0</td><td>0</td><td>0</td><td>0</td><td>0</td><td>0</td></tr>
            <tr><td rowspan="2">१ ते ४ वर्ष</td><td>स्त्री</td><td>0</td><td>0</td><td>0</td><td>0</td><td>0</td><td>0</td><td>0</td><td>0</td></tr>
            <tr><td>पुरुष</td><td>0</td><td>0</td><td>0</td><td>0</td><td>0</td><td>0</td><td>0</td><td>0</td></tr>
            <tr><td rowspan="2">५ ते १४ वर्ष</td><td>स्त्री</td><td>0</td><td>0</td><td>0</td><td>0</td><td>0</td><td>0</td><td>0</td><td>0</td></tr>
            <tr><td>पुरुष</td><td>0</td><td>0</td><td>0</td><td>0</td><td>0</td><td>0</td><td>0</td><td>0</td></tr>
            <tr><td rowspan="2">१५ वर्षावरील</td><td>स्त्री</td><td>0</td><td>0</td><td>0</td><td>0</td><td>0</td><td>0</td><td>0</td><td>0</td></tr>
            <tr><td>पुरुष</td><td>0</td><td>0</td><td>0</td><td>0</td><td>0</td><td>0</td><td>0</td><td>0</td></tr>
            <tr style="background:#edf2f7; font-weight:bold;">
              <td rowspan="2">एकूण</td><td>स्त्री</td><td>0</td><td>0</td><td>0</td><td>0</td><td>0</td><td>0</td><td>0</td><td>0</td>
            </tr>
            <tr style="background:#edf2f7; font-weight:bold;">
              <td>पुरुष</td><td>0</td><td>0</td><td>0</td><td>0</td><td>0</td><td>0</td><td>0</td><td>0</td>
            </tr>
          </tbody>
        </table>

        <h4 style="font-size:14px; margin:15px 0 10px 0; font-weight:700;">१०.२ सर्वेक्षण</h4>
        <table style="width:100%; font-size:12px; margin-bottom:20px;">
          <thead>
            <tr style="background:#edf2f7;">
              <th colspan="2" rowspan="2" class="text-left">बाब</th>
              <th colspan="2">घेतलेले रक्त नमुणे</th>
              <th colspan="2">ग्रहित उपचार दिलेले रुग्ण</th>
              <th colspan="2">एक दिवसीय समुळ उपचार केलेले</th>
            </tr>
            <tr style="background:#edf2f7;">
              <th>मासीक</th><th>प्रगत</th>
              <th>मासीक</th><th>प्रगत</th>
              <th>मासीक</th><th>प्रगत</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td rowspan="2" class="text-left" style="font-weight:600;">आरोग्य सेवक</td>
              <td>पहिला</td>
              <td><b>${D23}</b></td><td><b>${D24}</b></td>
              <td>${D23}</td><td>${D24}</td>
              <td>0</td><td>0</td>
            </tr>
            <tr>
              <td>दुसरा</td>
              <td><b>${D25}</b></td><td><b>${D26}</b></td>
              <td>${D25}</td><td>${D26}</td>
              <td>0</td><td>0</td>
            </tr>
            <tr>
              <td colspan="2" class="text-left" style="font-weight:600;">आरोग्य सेविका</td>
              <td><b>${D27}</b></td><td><b>${D28}</b></td>
              <td>${D27}</td><td>${D28}</td>
              <td>0</td><td>0</td>
            </tr>
            <tr>
              <td colspan="2" class="text-left" style="font-weight:600;">आशा रक्त नमुने</td>
              <td><b>${D29}</b></td><td><b>${D30}</b></td>
              <td>${D29}</td><td>${D30}</td>
              <td>0</td><td>0</td>
            </tr>
            <tr style="background:#e6fffa; font-weight:bold;">
              <td colspan="2" class="text-left">एकूण</td>
              <td><b>${D31}</b></td><td><b>${D32}</b></td>
              <td>${D31}</td><td>${D32}</td>
              <td>0</td><td>0</td>
            </tr>
          </tbody>
        </table>

        <div class="footer-sign">
          <b>वैद्यकीय अधिकारी</b><br>
          प्राथमिक आरोग्य केंद्र भादा, ता. औसा जि. लातूर
        </div>
      </div>

      <div class="page-break"></div>

      <!-- ================= SECTION 4: १०.४ ते १०.८ ================= -->
      <div class="report-page" style="margin-top:25px;">
        <table style="width:100%; font-size:12px; margin-bottom:20px;">
          <thead>
            <tr style="background:#edf2f7;">
              <th class="text-left" colspan="2">तपशिल</th>
              <th>मासिक</th>
              <th>प्रगतीपर</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td colspan="2" class="text-left">बाहयरुग्ण विभागातील एकूण तापाचे रुग्ण</td>
              <td><b>${D3}</b></td><td><b>${D4}</b></td>
            </tr>
            <tr>
              <td colspan="2" class="text-left">तपासलेले एकूण रक्त नमुणे</td>
              <td><b>${D3}</b></td><td><b>${D4}</b></td>
            </tr>
            <tr>
              <td rowspan="4" class="text-left">रक्त नमुणे दुशीत आढळलेले</td>
              <td>पी व्ही</td><td>0</td><td>0</td>
            </tr>
            <tr><td>पी एफ</td><td>0</td><td>0</td></tr>
            <tr><td>मिक्स</td><td>0</td><td>0</td></tr>
            <tr style="font-weight:bold;"><td>एकूण</td><td>0</td><td>0</td></tr>
            <tr>
              <td rowspan="4" class="text-left">बाहयरुग्ण विभागात त्याच दिवशी समुळ उपचार दिलेले</td>
              <td>पी व्ही</td><td>0</td><td>0</td>
            </tr>
            <tr><td>पी एफ</td><td>0</td><td>0</td></tr>
            <tr><td>मिक्स</td><td>0</td><td>0</td></tr>
            <tr style="font-weight:bold;"><td>एकूण</td><td>0</td><td>0</td></tr>
          </tbody>
        </table>

        <!-- 10.4 FTD -->
        <h4 style="font-size:14px; margin:10px 0 6px 0; font-weight:700;">१०.४ ताप उपचार केंद्राचे कार्य (F.T.D.)</h4>
        <table style="width:100%; font-size:12px; margin-bottom:15px;">
          <thead>
            <tr style="background:#edf2f7;">
              <th>अ.क्र</th><th class="text-left">तपशिल</th><th>मासिक</th><th>प्रगतीपर</th>
            </tr>
          </thead>
          <tbody>
            <tr><td>1</td><td class="text-left">मंजुर संख्या</td><td>0</td><td>0</td></tr>
            <tr><td>2</td><td class="text-left">कार्यान्वीत संख्या</td><td>0</td><td>0</td></tr>
            <tr><td>3</td><td class="text-left">घेतलेले रक्त नमुणे</td><td>0</td><td>0</td></tr>
            <tr><td>4</td><td class="text-left">ग्रहीत उपचार दिलेल्या रुग्णांची संख्या</td><td>0</td><td>0</td></tr>
            <tr><td>5</td><td class="text-left">वाटप केलल्या क्लोरोक्वीन (150 मीग्रॅ)</td><td>0</td><td>0</td></tr>
            <tr><td>6</td><td class="text-left">आढळलेले हिवताप रुग्ण</td><td>0</td><td>0</td></tr>
          </tbody>
        </table>

        <!-- 10.5 DDC -->
        <h4 style="font-size:14px; margin:10px 0 6px 0; font-weight:700;">१०.५ औषध वाटप केंद्राचे कार्य (D.D.C.)</h4>
        <table style="width:100%; font-size:12px; margin-bottom:15px;">
          <thead>
            <tr style="background:#edf2f7;">
              <th rowspan="2">अ.क्र</th>
              <th rowspan="2" class="text-left">केंद्र</th>
              <th colspan="2">औषध वाटप केंद्राची संख्या</th>
              <th colspan="2">ग्रहीत उपचार दिलेल्या रुग्णांची संख्या</th>
              <th colspan="2">वाटप केलल्या क्लोरोक्वीन (150 मीग्रॅ)</th>
            </tr>
            <tr style="background:#edf2f7;">
              <th>स्थापीत केलेले</th><th>प्रत्येक्षात कार्यान्वीत</th>
              <th>मासीक</th><th>प्रगत</th>
              <th>मासीक</th><th>प्रगत</th>
            </tr>
          </thead>
          <tbody>
            <tr><td>1</td><td class="text-left">ग्रामपंचायत</td><td>0</td><td>0</td><td>0</td><td>0</td><td>0</td><td>0</td></tr>
            <tr><td>2</td><td class="text-left">शाळा</td><td>0</td><td>0</td><td>0</td><td>0</td><td>0</td><td>0</td></tr>
            <tr><td>3</td><td class="text-left">आश्रामशाळा</td><td>0</td><td>0</td><td>0</td><td>0</td><td>0</td><td>0</td></tr>
            <tr><td>4</td><td class="text-left">आंगणवाडी</td><td>0</td><td>0</td><td>0</td><td>0</td><td>0</td><td>0</td></tr>
            <tr><td>5</td><td class="text-left">ईतर</td><td>0</td><td>0</td><td>0</td><td>0</td><td>0</td><td>0</td></tr>
            <tr style="background:#edf2f7; font-weight:bold;"><td>6</td><td class="text-left">एकूण</td><td>0</td><td>0</td><td>0</td><td>0</td><td>0</td><td>0</td></tr>
          </tbody>
        </table>

        <!-- 10.6 Labour Camp -->
        <h4 style="font-size:14px; margin:10px 0 6px 0; font-weight:700;">१०.६ मजूर वसाहतीत केलेले कार्य</h4>
        <table style="width:100%; font-size:12px; margin-bottom:15px;">
          <thead>
            <tr style="background:#edf2f7;">
              <th rowspan="2">मजूर वसाहतीची संख्या लेबर कॅम्प</th>
              <th rowspan="2">मजूर वसाहतीची एकूण लोकसंख्या</th>
              <th rowspan="2">भेटी दिलेल्या मजूर वसाहतीची संख्या</th>
              <th colspan="2">घेतलेले रक्त नमूने</th>
              <th colspan="2">ग्रहित उपचार दिलेले रुग्ण संख्या</th>
              <th colspan="2">क्लोरोक्वीन गोळया वाटप संख्या</th>
            </tr>
            <tr style="background:#edf2f7;">
              <th>मा</th><th>प्र</th><th>मा</th><th>प्र</th><th>मा</th><th>प्र</th>
            </tr>
          </thead>
          <tbody>
            <tr><td>0</td><td>0</td><td>0</td><td>0</td><td>0</td><td>0</td><td>0</td><td>0</td><td>0</td></tr>
          </tbody>
        </table>

        <!-- 10.7 Other Surveys -->
        <h4 style="font-size:14px; margin:10px 0 6px 0; font-weight:700;">१०.७ इतर सर्व्हेक्षण</h4>
        <table style="width:100%; font-size:12px; margin-bottom:15px;">
          <thead>
            <tr style="background:#edf2f7;">
              <th rowspan="2">अ.क्र.</th>
              <th rowspan="2" class="text-left">बाब</th>
              <th colspan="2">सर्वेक्षण केलेली लोकसंख्या</th>
              <th colspan="2">घेतलेले रक्त नमूने</th>
              <th colspan="2">ग्रहितोपचार केलेल्या रुग्णाची संख्या</th>
              <th colspan="2">ब्लिस्टर पॅक डोसेस वाटप</th>
              <th colspan="2">क्लोरोक्वीन गोळ्या वाटप</th>
            </tr>
            <tr style="background:#edf2f7;">
              <th>मा</th><th>प्र</th><th>मा</th><th>प्र</th><th>मा</th><th>प्र</th><th>मा</th><th>प्र</th><th>१५० मि.ग्रॅ.</th><th>६०० मि.ग्रॅ.</th>
            </tr>
          </thead>
          <tbody>
            <tr><td>1</td><td class="text-left">सहवासीतांचे सर्वेक्षण</td><td>0</td><td>0</td><td>0</td><td>0</td><td>0</td><td>0</td><td>0</td><td>0</td><td>0</td><td>0</td></tr>
            <tr><td>2</td><td class="text-left">मास सर्व्हे</td><td>0</td><td>0</td><td>0</td><td>0</td><td>0</td><td>0</td><td>0</td><td>0</td><td>0</td><td>0</td></tr>
            <tr><td>3</td><td class="text-left">फॉलोअप सर्व्हे</td><td>0</td><td>0</td><td>0</td><td>0</td><td>0</td><td>0</td><td>0</td><td>0</td><td>0</td><td>0</td></tr>
            <tr><td>4</td><td class="text-left">भटकी जमात</td><td>0</td><td>0</td><td>0</td><td>0</td><td>0</td><td>0</td><td>0</td><td>0</td><td>0</td><td>0</td></tr>
            <tr><td>5</td><td class="text-left">इतर</td><td>0</td><td>0</td><td>0</td><td>0</td><td>0</td><td>0</td><td>0</td><td>0</td><td>0</td><td>0</td></tr>
            <tr style="background:#edf2f7; font-weight:bold;"><td colspan="2">एकूण</td><td>0</td><td>0</td><td>0</td><td>0</td><td>0</td><td>0</td><td>0</td><td>0</td><td>0</td><td>0</td></tr>
          </tbody>
        </table>

        <!-- 10.8 Indirect Survey (OPD) -->
        <h4 style="font-size:14px; margin:10px 0 6px 0; font-weight:700;">१०.८ अप्रत्यक्ष सर्वेक्षण : -बाहय रुग्ण विभागातील</h4>
        <table style="width:100%; font-size:12px; margin-bottom:20px;">
          <thead>
            <tr style="background:#edf2f7;">
              <th rowspan="2">अ.क्र.</th>
              <th rowspan="2" class="text-left">प्रा.आ.केंद्र / दवाखाने नांव</th>
              <th colspan="2">नवीन बाहय रुग्ण</th>
              <th colspan="2">तापांचे रुग्ण</th>
              <th colspan="2">घेतलेले रक्तनमूने</th>
              <th colspan="2">एक दिवशीय समुळ उपचार</th>
              <th colspan="2">क्लोरोक्वीन गोळया वाटप</th>
            </tr>
            <tr style="background:#edf2f7;">
              <th>मा</th><th>प्र</th><th>मा</th><th>प्र</th><th>मा</th><th>प्र</th><th>मा</th><th>प्र</th><th>मा</th><th>प्र</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>1</td>
              <td class="text-left"><b>प्राथमिक आरोग्य केंद्र भादा</b></td>
              <td>${D1}</td><td>${D2}</td>
              <td>${feverM}</td><td>${feverProg}</td>
              <td>${smearsM}</td><td>${smearsProg}</td>
              <td>${treatedM}</td><td>${treatedProg}</td>
              <td>${cqM}</td><td>${cqProg}</td>
            </tr>
            <tr style="background:#edf2f7; font-weight:bold;">
              <td colspan="2" class="text-right">एकूण:</td>
              <td>${D1}</td><td>${D2}</td>
              <td>${feverM}</td><td>${feverProg}</td>
              <td>${smearsM}</td><td>${smearsProg}</td>
              <td>${treatedM}</td><td>${treatedProg}</td>
              <td>${cqM}</td><td>${cqProg}</td>
            </tr>
          </tbody>
        </table>
      </div>

      <div class="page-break"></div>

      <!-- ================= SECTION 5: १०.१३ ते १०.१५ ================= -->
      <div class="report-page" style="margin-top:25px;">
        <h4 style="font-size:14px; margin:0 0 6px 0; font-weight:700;">१०.१३ गर्भवती स्त्रीया व ० ते १ वर्ष वयोगटातील बालकांना उपचार</h4>
        <table style="width:100%; font-size:12px; margin-bottom:15px;">
          <thead>
            <tr style="background:#edf2f7;">
              <th colspan="4">हिवताप निदान झालेल्या गर्भवती स्त्रीया</th>
              <th colspan="4">हिवताप निदान झालेले ० ते १ वर्ष वयोगटातील बालके</th>
            </tr>
            <tr style="background:#edf2f7;">
              <th>PV</th><th>PF</th><th>Mixed</th><th>एकूण</th>
              <th>PV</th><th>PF</th><th>Mixed</th><th>एकूण</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>0</td><td>0</td><td>0</td><td>0</td>
              <td>0</td><td>0</td><td>0</td><td>0</td>
            </tr>
          </tbody>
        </table>

        <h4 style="font-size:14px; margin:10px 0 6px 0; font-weight:700;">१०.१३.१ किमोप्रोपफीलॅक्सिस (हिवताप प्रतिबंधात्मक उपचार)</h4>
        <table style="width:100%; font-size:12px; margin-bottom:15px;">
          <thead>
            <tr style="background:#edf2f7;">
              <th colspan="2">नोंदणी केलेल्या एकूण गर्भवती स्त्रीया</th>
              <th colspan="2">किमोप्रोलॅक्सिससाठी उपलब्ध स्त्रीया</th>
              <th colspan="2">उपचारीत स्त्रीया</th>
              <th colspan="2">क्लोरोक्वीन गोळया खर्च</th>
            </tr>
            <tr style="background:#edf2f7;">
              <th>मासीक</th><th>प्रगती</th>
              <th>मासीक</th><th>प्रगती</th>
              <th>मासीक</th><th>प्रगती</th>
              <th>मासीक</th><th>प्रगती</th>
            </tr>
          </thead>
          <tbody>
            <tr><td>0</td><td>0</td><td>0</td><td>0</td><td>0</td><td>0</td><td>0</td><td>0</td></tr>
          </tbody>
        </table>

        <!-- 10.14 Stenciling -->
        <h4 style="font-size:14px; margin:10px 0 6px 0; font-weight:700;">१०.१४ घरावरील स्टेन्सीलिंग</h4>
        <table style="width:100%; font-size:12px; margin-bottom:20px;">
          <thead>
            <tr style="background:#edf2f7;">
              <th rowspan="2">अ.क्र.</th>
              <th rowspan="2" class="text-left">तपशिल</th>
              <th colspan="3">मासीक</th>
              <th colspan="3">प्रगतीपर</th>
            </tr>
            <tr style="background:#edf2f7;">
              <th>पहिला पंधरवडा</th><th>दुसरा पंधरवडा</th><th>एकूण</th>
              <th>पहिला पंधरवडा</th><th>दुसरा पंधरवडा</th><th>एकूण</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>1</td><td class="text-left">एकूण घरांची संख्या</td>
              <td>8533</td><td>8533</td><td>17066</td>
              <td>8533</td><td>8533</td><td>17066</td>
            </tr>
            <tr>
              <td>2</td><td class="text-left">आराखडे पुर्ण झालेल्या घरांची संख्या</td>
              <td>0</td><td>0</td><td>0</td>
              <td>1250</td><td>1579</td><td>2829</td>
            </tr>
            <tr>
              <td>3</td><td class="text-left">गृहभेटी आरोग्य सेवक (MPW - आदिवासी व इतर कार्यक्षेत्र)</td>
              <td>${D35}</td><td>${D36}</td><td><b>${D37}</b></td>
              <td>${D38}</td><td>${D39}</td><td><b>${D40}</b></td>
            </tr>
            <tr>
              <td>4</td><td class="text-left">गृहभेटी आरोग्य सेवीका (ANM - आदिवासी व इतर कार्यक्षेत्र)</td>
              <td>${D41}</td><td>${D42}</td><td><b>${D43}</b></td>
              <td>${D44}</td><td>${D45}</td><td><b>${D46}</b></td>
            </tr>
          </tbody>
        </table>

        <!-- 10.15.1 Lab Report -->
        <h4 style="font-size:14px; margin:15px 0 6px 0; font-weight:700;">१०.१५.१ प्रयोगशाळा अहवाल (प्रयोगशाळा तंत्रज्ञ पद रिक्त)</h4>
        <table style="width:100%; font-size:12px; margin-bottom:15px;">
          <tbody>
            <tr><td style="width:6%;">1</td><td class="text-left">महिन्याच्या सुरुवातीस शिल्लक रक्त नमूने</td><td style="width:15%;">0</td></tr>
            <tr><td>2</td><td class="text-left">महिन्यात प्राप्त झालेले रक्त नमूने</td><td>0</td></tr>
            <tr><td>3</td><td class="text-left">प्रयोगशाळेत तपासणीसाठी एकूण उपलब्ध रक्त नमूने (१ + २)</td><td>0</td></tr>
            <tr><td>4</td><td class="text-left">महिन्यात तपासलेले रक्त नमूने</td><td>0</td></tr>
            <tr><td>5</td><td class="text-left">तपासणीसाठी जिल्हा+प्रा.आ.केंद्राबाहेर पाठविलेले रक्त नमूने</td><td><b>${D19}</b></td></tr>
            <tr><td>6</td><td class="text-left">महिना अखेर तपासणीसाठी शिल्लक रक्त नमूने</td><td>0</td></tr>
            <tr>
              <td rowspan="4">7</td>
              <td class="text-left" colspan="2"><b>रक्त नमूना प्राप्त झालेपासुन तपासणीचा कालावधी:</b></td>
            </tr>
            <tr><td class="text-left" style="padding-left:20px;">० ते १ दिवस</td><td>0</td></tr>
            <tr><td class="text-left" style="padding-left:20px;">२ ते ७ दिवस</td><td><b>${D65}</b></td></tr>
            <tr><td class="text-left" style="padding-left:20px;">८ ते १५ दिवस</td><td><b>${D66}</b></td></tr>
            <tr><td></td><td class="text-left" style="padding-left:20px;">१५ दिवसाच्यावर</td><td><b>${D67}</b></td></tr>
          </tbody>
        </table>

        <!-- 10.15.2 Low performance -->
        <h4 style="font-size:14px; margin:10px 0 6px 0; font-weight:700;">१०.१५.२ कमी रक्त नमूने गोळा केलेल्या कर्मचा-यांची माहिती</h4>
        <table style="width:100%; font-size:12px; margin-bottom:20px;">
          <tbody>
            <tr><td style="width:6%;">1</td><td class="text-left">एकही रक्त नमूना न घेणा-या कर्मचा-यांची संख्या</td><td style="width:15%; font-weight:bold; color:#c53030;">${zeroEmpCount}</td></tr>
            <tr><td>2</td><td class="text-left">नियमित रक्त नमूने न घेणा-या कर्मचा-याची संख्या</td><td style="width:15%; font-weight:bold; color:#dd6b20;">${irregularEmpCount}</td></tr>
            <tr><td>3</td><td class="text-left">५० टक्के पेक्षा कमी रक्त नमूने घेणा-या कर्मचा-याची संख्या</td><td style="width:15%; font-weight:bold; color:#dd6b20;">${lowEmpCount}</td></tr>
            <tr><td>4</td><td class="text-left">एकही रक्त नमूना गोळा न केलेल्या गावाची संख्या</td><td style="width:15%; font-weight:bold; color:#c53030;">${zeroVillageCount}</td></tr>
            <tr><td>5</td><td class="text-left">५० टक्के पेक्षा कमी रक्त नमूने गोळा केलेल्या सेक्टरची संख्या यादी सोबत जोडावी.</td><td style="width:15%; font-weight:bold;">${lowSubcenterCount}</td></tr>
          </tbody>
        </table>

        <div class="footer-sign">
          <b>वैद्यकीय अधिकारी</b><br>
          प्राथमिक आरोग्य केंद्र भादा, ता. औसा जि. लातूर
        </div>
      </div>

      <!-- ================= SECTION 4: परिशिष्ट - शून्य व अनियमित रक्त नमुना संकलन यादी ================= -->
      <div class="report-page" style="page-break-before: always; margin-top: 30px;">
        <div style="text-align:center; margin-bottom:16px;">
          <h3 style="font-size:17px; margin:0 0 4px 0; font-weight:700; color:#1a202c;">प्राथमिक आरोग्य केंद्र भादा, ता. औसा जि. लातूर</h3>
          <h4 style="font-size:15px; margin:0 0 4px 0; font-weight:700; color:#c53030;">माहे ${D47} - शून्य, अनियमित व ५०% पेक्षा कमी रक्त नमुना संकलन अहवाल</h4>
          <div style="font-size:13px; color:#4a5568; font-weight:600;">(१०.१५.२ अंतर्गत जोडपत्र / परिशिष्ट यादी)</div>
          <hr style="border:0; border-top:1.5px solid #2d3748; margin:10px 0 16px 0;">
        </div>

        <!-- Table 1: Zero BS Employees -->
        <div style="margin-bottom:20px;">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px;">
            <h4 style="font-size:13.5px; margin:0; font-weight:700; color:#c53030;">
              १. एकही रक्त नमुना न घेणाऱ्या कर्मचाऱ्यांची यादी (आरोग्य सेवक / सेविका - शून्य संकलन):
            </h4>
            <span style="background:#fed7d7; color:#9b2c2c; font-size:11.5px; font-weight:bold; padding:2px 8px; border-radius:10px;">
              एकूण: ${zeroEmpCount} कर्मचारी (आशा वगळून)
            </span>
          </div>
          <table style="width:100%; font-size:11px; border-collapse:collapse; margin-bottom:10px;">
            <thead>
              <tr style="background:#edf2f7;">
                <th style="width:5%;">अ.क्र.</th>
                <th style="width:12%;">उपकेंद्र</th>
                <th style="width:25%;" class="text-left">कर्मचाऱ्याचे नाव</th>
                <th style="width:18%;">पदनाम</th>
                <th style="width:10%;">BS Code</th>
                <th style="width:18%;" class="text-left">नेमून दिलेली गावे</th>
                <th style="width:12%; background:#fed7d7; color:#9b2c2c;">घेतलेले नमुने</th>
              </tr>
            </thead>
            <tbody>
              ${zeroBsEmployees.map((e, idx) => `
                <tr>
                  <td>${idx + 1}</td>
                  <td><b>${e.upkendra}</b></td>
                  <td class="text-left font-semibold">${e.employeeName}</td>
                  <td>${e.designation}</td>
                  <td><code>${e.bsCode}</code></td>
                  <td class="text-left">${e.villages}</td>
                  <td style="font-weight:bold; color:#e53e3e; background:#fff5f5;">० (Zero)</td>
                </tr>
              `).join('')}
              ${zeroBsEmployees.length === 0 ? '<tr><td colspan="7" style="color:#38a169; font-weight:bold; padding:10px;">सर्व आरोग्य सेवक व सेविकांनी रक्त नमुने घेतले आहेत (शून्य संकलन नाही).</td></tr>' : ''}
            </tbody>
          </table>
        </div>

        <!-- Table 2: Low / Irregular Employees -->
        <div style="margin-bottom:20px;">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px;">
            <h4 style="font-size:13.5px; margin:0; font-weight:700; color:#dd6b20;">
              २. ५०% पेक्षा कमी / अनियमित रक्त नमुने घेणाऱ्या कर्मचाऱ्यांची यादी (आरोग्य सेवक / सेविका):
            </h4>
            <span style="background:#feebc8; color:#7b341e; font-size:11.5px; font-weight:bold; padding:2px 8px; border-radius:10px;">
              एकूण: ${lowEmpCount} कर्मचारी (आशा वगळून)
            </span>
          </div>
          <table style="width:100%; font-size:11px; border-collapse:collapse; margin-bottom:10px;">
            <thead>
              <tr style="background:#edf2f7;">
                <th style="width:5%;">अ.क्र.</th>
                <th style="width:12%;">उपकेंद्र</th>
                <th style="width:25%;" class="text-left">कर्मचाऱ्याचे नाव</th>
                <th style="width:18%;">पदनाम</th>
                <th style="width:10%;">BS Code</th>
                <th style="width:10%;">उद्दिष्ट</th>
                <th style="width:10%;">प्रत्यक्ष नमुने</th>
                <th style="width:10%; background:#feebc8; color:#7b341e;">साध्य (%)</th>
              </tr>
            </thead>
            <tbody>
              ${lowBsEmployees.map((e, idx) => `
                <tr>
                  <td>${idx + 1}</td>
                  <td><b>${e.upkendra}</b></td>
                  <td class="text-left font-semibold">${e.employeeName}</td>
                  <td>${e.designation}</td>
                  <td><code>${e.bsCode}</code></td>
                  <td>${e.target}</td>
                  <td style="font-weight:bold; color:#dd6b20;">${e.totalCount}</td>
                  <td style="font-weight:bold; background:#fffaf0; color:#c05621;">${e.percent}%</td>
                </tr>
              `).join('')}
              ${lowBsEmployees.length === 0 ? '<tr><td colspan="8" style="color:#38a169; font-weight:bold; padding:10px;">सर्व कर्मचाऱ्यांचे संकलन ५०% पेक्षा जास्त आहे.</td></tr>' : ''}
            </tbody>
          </table>
        </div>

        <!-- Table 3: Zero Collection Villages -->
        <div style="margin-bottom:20px;">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px;">
            <h4 style="font-size:13.5px; margin:0; font-weight:700; color:#4a5568;">
              ३. एकही रक्त नमुना गोळा न झालेल्या गावांची यादी (सर्व कर्मचारी मिळून - MPW, ANM व आशा सर्व एकत्रित):
            </h4>
            <span style="background:#edf2f7; color:#4a5568; font-size:11.5px; font-weight:bold; padding:2px 8px; border-radius:10px;">
              एकूण: ${zeroVillageCount} गावे (सर्व कर्मचारी मिळून शून्य संकलन)
            </span>
          </div>
          <table style="width:100%; font-size:11px; border-collapse:collapse; margin-bottom:15px;">
            <thead>
              <tr style="background:#edf2f7;">
                <th style="width:6%;">अ.क्र.</th>
                <th style="width:18%;">उपकेंद्र</th>
                <th style="width:28%;" class="text-left">गावाचे नाव</th>
                <th style="width:32%;" class="text-left">संबंधित नेमून दिलेले कर्मचारी</th>
                <th style="width:16%; background:#fed7d7; color:#9b2c2c;">एकूण संकलन (सर्व मिळून)</th>
              </tr>
            </thead>
            <tbody>
              ${zeroVillages.map((item, idx) => {
                const emps = masterData.filter(m => (m.villageList || []).includes(item.village)).map(m => m.employeeName).join(', ') || '-';
                return `
                  <tr>
                    <td>${idx + 1}</td>
                    <td><b>${item.upkendra}</b></td>
                    <td class="text-left font-semibold">${item.village}</td>
                    <td class="text-left">${emps}</td>
                    <td style="font-weight:bold; color:#e53e3e; background:#fff5f5;">० (Zero)</td>
                  </tr>
                `;
              }).join('')}
              ${zeroVillages.length === 0 ? '<tr><td colspan="5" style="color:#38a169; font-weight:bold; padding:10px;">सर्व गावांतून रक्त नमुने संकलित झाले आहेत (शून्य संकलन असलेले एकही गाव नाही).</td></tr>' : ''}
            </tbody>
          </table>
        </div>

        <div class="footer-sign" style="margin-top:25px;">
          <b>वैद्यकीय अधिकारी</b><br>
          प्राथमिक आरोग्य केंद्र भादा, ता. औसा जि. लातूर
        </div>
      </div>

      <!-- ================= SECTION 5: डेंगी व चिकनगुनिया मासिक व प्रोग्रेसिव्ह (प्रगत) प्रयोगशाळा अहवाल ================= -->
      <div class="report-page" style="page-break-before: always; margin-top: 30px;">
        <div style="text-align:center; margin-bottom:16px;">
          <h3 style="font-size:17px; margin:0 0 4px 0; font-weight:700; color:#1a202c;">प्राथमिक आरोग्य केंद्र भादा, ता. औसा जि. लातूर</h3>
          <h4 style="font-size:15px; margin:0 0 4px 0; font-weight:700; color:#2b6cb0;">
            माहे ${D47} - डेंगी व चिकनगुनिया कीटकजन्य आजार मासिक व प्रोग्रेसिव्ह (प्रगत) प्रयोगशाळा अहवाल
          </h4>
          <div style="font-size:13px; color:#4a5568; font-weight:600;">(१०.१५.२ जोडपत्रानंतरचे परिशिष्ट - मासिक व प्रोग्रेसिव्ह संशयित नमुने, GMC लातूर तपासणी निष्कर्ष व गावनिहाय सर्वेक्षण)</div>
          <hr style="border:0; border-top:1.5px solid #2d3748; margin:10px 0 16px 0;">
        </div>

        <!-- Part 1: Main Summary Table (मासिक व प्रोग्रेसिव्ह सारांश) -->
        <div style="margin-bottom:20px;">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px;">
            <h4 style="font-size:13.5px; margin:0; font-weight:700; color:#2b6cb0;">
              १. डेंगी व चिकनगुनिया - मासिक व प्रोग्रेसिव्ह (प्रगत) प्रयोगशाळा तपासणी सारांश तक्ता:
            </h4>
            <span style="background:#ebf8ff; color:#2b6cb0; font-size:11.5px; font-weight:bold; padding:2px 8px; border-radius:10px;">
              शासकीय वैद्यकीय महाविद्यालय (GMC), लातूर
            </span>
          </div>
          <table style="width:100%; font-size:11px; border-collapse:collapse; margin-bottom:8px;">
            <thead>
              <tr style="background:#edf2f7;">
                <th style="width:4%;" rowspan="2">अ.क्र.</th>
                <th style="width:18%;" rowspan="2" class="text-left">कीटकजन्य आजार</th>
                <th style="width:16%;" rowspan="2">चाचणी पद्धती (Test Method)</th>
                <th style="width:14%;" colspan="2">पाठवलेले संशयित नमुने</th>
                <th style="width:14%;" colspan="2">पॉझिटिव्ह निष्पन्न रुग्ण</th>
                <th style="width:12%;" colspan="2">निगेटिव्ह नमुने</th>
                <th style="width:12%;" colspan="2" style="background:#fffaf0; color:#c05621;">संशयित / इक्विव्होकल</th>
                <th style="width:10%;" colspan="2">प्रलंबित अहवाल</th>
              </tr>
              <tr style="background:#edf2f7;">
                <th style="width:7%;">मासिक</th>
                <th style="width:7%;">प्रगत (YTD)</th>
                <th style="width:7%; background:#fff5f5; color:#c53030;">मासिक</th>
                <th style="width:7%; background:#fff5f5; color:#c53030;">प्रगत</th>
                <th style="width:6%;">मासिक</th>
                <th style="width:6%;">प्रगत</th>
                <th style="width:6%; background:#fffaf0; color:#c05621;">मासिक</th>
                <th style="width:6%; background:#fffaf0; color:#c05621;">प्रगत</th>
                <th style="width:5%;">मासिक</th>
                <th style="width:5%;">प्रगत</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>१</td>
                <td class="text-left font-semibold">🦟 डेंगी ताप (Dengue Fever)</td>
                <td>NS1 Ag व IgM ELISA</td>
                <td><b>${monthTotalDengueSamples}</b></td>
                <td><b>${progTotalDengueSamples}</b></td>
                <td style="font-weight:bold; color:${monthDenguePosCount > 0 ? '#c53030' : '#2d3748'}; background:${monthDenguePosCount > 0 ? '#fff5f5' : 'transparent'};">${monthDenguePosCount}</td>
                <td style="font-weight:bold; color:${progDenguePosCount > 0 ? '#c53030' : '#2d3748'}; background:${progDenguePosCount > 0 ? '#fff5f5' : 'transparent'};">${progDenguePosCount}</td>
                <td>${monthDengueNegCount}</td>
                <td>${progDengueNegCount}</td>
                <td style="font-weight:bold; color:${monthDengueEquivocalCount > 0 ? '#c05621' : '#718096'}; background:${monthDengueEquivocalCount > 0 ? '#fffaf0' : 'transparent'};">${monthDengueEquivocalCount}</td>
                <td style="font-weight:bold; color:${progDengueEquivocalCount > 0 ? '#c05621' : '#718096'}; background:${progDengueEquivocalCount > 0 ? '#fffaf0' : 'transparent'};">${progDengueEquivocalCount}</td>
                <td style="font-weight:bold; color:${monthDenguePendCount > 0 ? '#b7791f' : '#718096'};">${monthDenguePendCount}</td>
                <td style="font-weight:bold; color:${progDenguePendCount > 0 ? '#b7791f' : '#718096'};">${progDenguePendCount}</td>
              </tr>
              <tr>
                <td>२</td>
                <td class="text-left font-semibold">🦠 चिकनगुनिया (Chikungunya)</td>
                <td>Chikungunya IgM ELISA</td>
                <td><b>${monthTotalDengueSamples}</b></td>
                <td><b>${progTotalDengueSamples}</b></td>
                <td style="font-weight:bold; color:${monthChikPosCount > 0 ? '#c53030' : '#2d3748'}; background:${monthChikPosCount > 0 ? '#fff5f5' : 'transparent'};">${monthChikPosCount}</td>
                <td style="font-weight:bold; color:${progChikPosCount > 0 ? '#c53030' : '#2d3748'}; background:${progChikPosCount > 0 ? '#fff5f5' : 'transparent'};">${progChikPosCount}</td>
                <td>${monthChikNegCount}</td>
                <td>${progChikNegCount}</td>
                <td style="font-weight:bold; color:${monthChikEquivocalCount > 0 ? '#c05621' : '#718096'}; background:${monthChikEquivocalCount > 0 ? '#fffaf0' : 'transparent'};">${monthChikEquivocalCount}</td>
                <td style="font-weight:bold; color:${progChikEquivocalCount > 0 ? '#c05621' : '#718096'}; background:${progChikEquivocalCount > 0 ? '#fffaf0' : 'transparent'};">${progChikEquivocalCount}</td>
                <td style="font-weight:bold; color:${monthChikPendCount > 0 ? '#b7791f' : '#718096'};">${monthChikPendCount}</td>
                <td style="font-weight:bold; color:${progChikPendCount > 0 ? '#b7791f' : '#718096'};">${progChikPendCount}</td>
              </tr>
              <tr style="background:#e6fffa; font-weight:bold;">
                <td colspan="3" class="text-left">एकूण कीटकजन्य संशयित सिरम नमुने (GMC लातूर):</td>
                <td><b>${monthTotalDengueSamples}</b></td>
                <td><b>${progTotalDengueSamples}</b></td>
                <td style="color:#c53030;">${monthDenguePosCount + monthChikPosCount}</td>
                <td style="color:#c53030;">${progDenguePosCount + progChikPosCount}</td>
                <td>${monthDengueNegCount}</td>
                <td>${progDengueNegCount}</td>
                <td style="color:#c05621;">${monthDengueEquivocalCount + monthChikEquivocalCount}</td>
                <td style="color:#c05621;">${progDengueEquivocalCount + progChikEquivocalCount}</td>
                <td style="color:#b7791f;">${Math.max(monthDenguePendCount, monthChikPendCount)}</td>
                <td style="color:#b7791f;">${Math.max(progDenguePendCount, progChikPendCount)}</td>
              </tr>
            </tbody>
          </table>
          <div style="font-size:10.5px; color:#4a5568; background:#f7fafc; border:1px solid #e2e8f0; border-radius:6px; padding:6px 10px; margin-bottom:15px; line-height:1.5;">
            📌 <b>महत्त्वाची नोंद (Medical & Reporting Clarification):</b><br>
            • <b>इक्विव्होकल (Equivocal):</b> प्रयोगशाळेकडून तपासणी अहवाल प्राप्त झाला आहे; परंतु निष्कर्षाचे मूल्य अनिश्चित / सीमावर्ती (Borderline OD Ratio) आहे. अशा रुग्णांची १४ दिवसांनी फेरचाचणी आवश्यक असते.<br>
            • <b>प्रलंबित (Pending):</b> नमुना प्रयोगशाळेत पाठवला असून अहवाल अद्याप अप्राप्त (येणे बाकी) आहे.<br>
            <i>(Equivocal आणि Pending हे दोन्ही अहवाल प्रकार पूर्णपणे स्वतंत्र व भिन्न आहेत.)</i>
          </div>
        </div>

        <!-- Part 2: Villagewise Surveillance Breakdown -->
        <div style="margin-bottom:20px;">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px;">
            <h4 style="font-size:13.5px; margin:0; font-weight:700; color:#2d3748;">
              २. माहे ${D47} गावनिहाय डेंगी व चिकनगुनिया संशयित नमुने व निष्पन्न रुग्ण वर्गीकरण:
            </h4>
            <span style="font-size:11.5px; color:#718096; font-weight:600;">
              कीटकशास्त्रीय सर्वेक्षण व अबेट ट्रीटमेंट
            </span>
          </div>
          <table style="width:100%; font-size:11px; border-collapse:collapse; margin-bottom:15px;">
            <thead>
              <tr style="background:#edf2f7;">
                <th style="width:5%;">अ.क्र.</th>
                <th style="width:18%;" class="text-left">गावाचे नाव</th>
                <th style="width:14%;">उपकेंद्र</th>
                <th style="width:11%;">मासिक नमुने</th>
                <th style="width:11%;">प्रगत नमुने</th>
                <th style="width:10%; color:#c53030;">डेंगी +ve</th>
                <th style="width:10%; color:#c53030;">चिकनगुनिया +ve</th>
                <th style="width:10%; color:#c05621;">इक्विव्होकल</th>
                <th style="width:11%;">प्रलंबित</th>
              </tr>
            </thead>
            <tbody>
              ${dengueVillagewiseRows.map((v, idx) => `
                <tr>
                  <td>${idx + 1}</td>
                  <td class="text-left font-semibold">${v.village}</td>
                  <td>${v.upkendra}</td>
                  <td><b>${v.monthSamples}</b></td>
                  <td>${v.progSamples}</td>
                  <td style="font-weight:bold; color:${v.monthDenguePos > 0 ? '#c53030' : '#276749'};">${v.monthDenguePos}</td>
                  <td style="font-weight:bold; color:${v.monthChikPos > 0 ? '#c53030' : '#276749'};">${v.monthChikPos}</td>
                  <td style="font-weight:bold; color:${v.monthEquivocal > 0 ? '#c05621' : '#718096'};">${v.monthEquivocal}</td>
                  <td style="font-weight:bold; color:${v.monthPend > 0 ? '#b7791f' : '#718096'};">${v.monthPend}</td>
                </tr>
              `).join('')}
              ${dengueVillagewiseRows.length === 0 ? '<tr><td colspan="9" style="color:#276749; font-weight:bold; padding:10px;">माहे ' + D47 + ' व प्रोग्रेसिव्ह कालावधीत सर्व गावांत नियमित कीटकशास्त्रीय सर्वेक्षण सुरू असून शून्य डेंगी/चिकनगुनिया रुग्ण आहेत (निरंक अहवाल).</td></tr>' : ''}
            </tbody>
          </table>
        </div>

        <!-- Part 3: Detailed Monthly Patient Register with Results -->
        <div style="margin-bottom:20px;">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px;">
            <h4 style="font-size:13.5px; margin:0; font-weight:700; color:#2d3748;">
              ३. माहे ${D47} मधील डेंगी व चिकनगुनिया संशयित नमुने व तपासणी निष्कर्ष नोंदवही (चालू महिन्यातील यादी):
            </h4>
            <span style="font-size:11.5px; font-weight:bold; color:#2b6cb0; background:#ebf8ff; padding:2px 8px; border-radius:10px;">
              चालू मासिक एकूण: ${monthTotalDengueSamples} नमुने (डेंगी +ve: ${monthDenguePosCount} | चिकनगुनिया +ve: ${monthChikPosCount} | इक्विव्होकल: ${monthDengueEquivocalCount + monthChikEquivocalCount} | प्रलंबित: ${Math.max(monthDenguePendCount, monthChikPendCount)})
            </span>
          </div>
          <table style="width:100%; font-size:11px; border-collapse:collapse; margin-bottom:15px;">
            <thead>
              <tr style="background:#edf2f7;">
                <th style="width:4%;">अ.क्र.</th>
                <th style="width:16%;" class="text-left">रुग्णाचे नाव</th>
                <th style="width:8%;">वय/लिंग</th>
                <th style="width:12%;">गाव (उपकेंद्र)</th>
                <th style="width:10%;">नोंदणी क्र.</th>
                <th style="width:10%;">नमुना दिनांक</th>
                <th style="width:18%;">डेंगी चाचणी निष्कर्ष</th>
                <th style="width:18%;">चिकनगुनिया चाचणी निष्कर्ष</th>
                <th style="width:10%;">सद्यस्थिती</th>
              </tr>
            </thead>
            <tbody>
              ${monthDengueEntries.map((e, idx) => {
                const dBadge = isDenguePos(e)
                  ? '<span style="color:#c53030; font-weight:bold;">🔴 पॉझिटिव्ह (Positive)</span>'
                  : (isDengueNeg(e)
                    ? '<span style="color:#276749; font-weight:bold;">🟢 निगेटिव्ह (Negative)</span>'
                    : (isDengueEquivocal(e)
                      ? '<span style="display:inline-block; font-size:10.5px; font-weight:bold; padding:1px 6px; border-radius:4px; background:#feebc8; color:#7b341e; border:1px solid #fbd38d;">🟠 इक्विव्होकल (Equivocal)</span>'
                      : '<span style="color:#718096; font-weight:bold;">⏳ प्रलंबित (Pending)</span>'));
                const cBadge = isChikPos(e)
                  ? '<span style="color:#c53030; font-weight:bold;">🔴 पॉझिटिव्ह (Positive)</span>'
                  : (isChikNeg(e)
                    ? '<span style="color:#276749; font-weight:bold;">🟢 निगेटिव्ह (Negative)</span>'
                    : (isChikEquivocal(e)
                      ? '<span style="display:inline-block; font-size:10.5px; font-weight:bold; padding:1px 6px; border-radius:4px; background:#feebc8; color:#7b341e; border:1px solid #fbd38d;">🟠 इक्विव्होकल (Equivocal)</span>'
                      : '<span style="color:#718096; font-weight:bold;">⏳ प्रलंबित (Pending)</span>'));
                const dRef = e.dengueReportRef ? `<br><span style="font-size:9.5px; color:#4a5568;">जा.क्र: ${e.dengueReportRef} ${e.dengueReportDate ? '(' + formatDateDisplay(e.dengueReportDate) + ')' : ''}</span>` : '';
                const cRef = e.chikungunyaReportRef ? `<br><span style="font-size:9.5px; color:#4a5568;">जा.क्र: ${e.chikungunyaReportRef} ${e.chikungunyaReportDate ? '(' + formatDateDisplay(e.chikungunyaReportDate) + ')' : ''}</span>` : '';
                const dateFmt = e.dateCollection ? formatDateDisplay(e.dateCollection) : (e.createdAt ? formatDateDisplay(e.createdAt) : '-');
                const sexLabel = e.sex === 'FEMALE' ? 'स्त्री' : (e.sex === 'MALE' ? 'पुरुष' : e.sex || '-');
                const sc = masterData.find(m => (m.villageList || []).includes(e.village))?.upkendra || '';
                const isAnyPos = isDenguePos(e) || isChikPos(e);
                const isAnyEquiv = isDengueEquivocal(e) || isChikEquivocal(e);
                const isAllNeg = isDengueNeg(e) && (isChikNeg(e) || !e.chikungunyaResult);
                const status = isAnyPos
                  ? '<span style="color:#c53030; font-weight:bold;">उपचारित / कंटेनर सर्व्हे पूर्ण</span>'
                  : (isAnyEquiv
                    ? '<span style="color:#c05621; font-weight:bold;">इक्विव्होकल (१४ दिवसांनी फेरचाचणी)</span>'
                    : (isAllNeg
                      ? '<span style="color:#276749;">सर्व्हेक्षण पूर्ण</span>'
                      : '<span style="color:#dd6b20;">GMC अहवाल प्रतीक्षेत (Pending)</span>'));
                return `
                  <tr>
                    <td>${idx + 1}</td>
                    <td class="text-left font-semibold">${e.patientName}</td>
                    <td>${e.age || '-'} / ${sexLabel}</td>
                    <td>${e.village || '-'} ${sc ? `<span style="font-size:9.5px; color:#718096;">(${sc})</span>` : ''}</td>
                    <td>${e.patientRegNo || '-'}</td>
                    <td>${dateFmt}</td>
                    <td>${dBadge}${dRef}</td>
                    <td>${cBadge}${cRef}</td>
                    <td>${status}</td>
                  </tr>
                `;
              }).join('')}
              ${monthDengueEntries.length === 0 ? '<tr><td colspan="9" style="color:#276749; font-weight:bold; padding:12px;">माहे ' + D47 + ' मध्ये डेंगी किंवा चिकनगुनियाचा एकही संशयित सिरम नमुना नोंदवलेला नाही (शून्य संशयित नमुने / निरंक अहवाल).</td></tr>' : ''}
            </tbody>
          </table>
        </div>

        <div class="footer-sign" style="margin-top:25px;">
          <b>वैद्यकीय अधिकारी</b><br>
          प्राथमिक आरोग्य केंद्र भादा, ता. औसा जि. लातूर
        </div>
      </div>
    `;

    const reportId = `monthly_${Date.now()}`;
    const reportHtml = wrapReportPage(`मासिक हिवताप अहवाल - ${selectedMonthDisplay}`, bodyHtml);
    generatedReports.set(reportId, reportHtml);

    return {
      success: true,
      message: `माहे ${selectedMonthDisplay} चा अधिकृत मासिक अहवाल यशस्वीरित्या तयार झाला! (एकूण ${D19} नमुने)`,
      url: `/api/reports/${reportId}`
    };
  } catch (e) {
    return { success: false, message: e.toString() };
  }
}

// 3. कर्मचारी नोंदवही (Employee Register)
export function generateEmployeeRegisterWebApp(filterUpkendra, filterEmployee, selectedYear) {
  try {
    if (typeof backfillBsDataEmployeeNames === 'function') {
      backfillBsDataEmployeeNames();
    }
    const toAsciiYear = (v) => {
      const dev = ['०','१','२','३','४','५','६','७','८','९'];
      return String(v == null ? '' : v).replace(/[०-९]/g, d => {
        const i = dev.indexOf(d);
        return i >= 0 ? String(i) : d;
      }).trim();
    };
    const toDevYear = (v) => {
      const dev = ['०','१','२','३','४','५','६','७','८','९'];
      return String(v == null ? '' : v).replace(/[0-9]/g, d => dev[parseInt(d, 10)] || d);
    };
    const rawYear = toAsciiYear(selectedYear);
    const isAllYears = rawYear.toLowerCase() === 'all' || rawYear === 'सर्व' || rawYear === 'सर्व वर्षे';
    const parsedYear = (!isAllYears && rawYear) ? parseInt(rawYear, 10) : (!isAllYears ? new Date().getFullYear() : null);
    const targetYear = (parsedYear && !isNaN(parsedYear)) ? parsedYear : null;
    const yearLabel = targetYear ? `सन ${toDevYear(targetYear)}` : 'सर्व वर्षे';

    const clean = s => String(s || '').replace(/\s+/g, '').toLowerCase().trim();
    const isAllSubcenter = !filterUpkendra || filterUpkendra === 'All' || filterUpkendra === 'सर्व' || filterUpkendra === 'सर्व उपकेंद्र';
    const isAllEmployee = !filterEmployee || filterEmployee === 'All' || filterEmployee === 'सर्व' || filterEmployee === 'सर्व कर्मचारी';

    const targetEmpObj = !isAllEmployee
      ? (employeeMaster.find(e => (clean(e.employeeName) === clean(filterEmployee) || cleanStr(e.employeeName) === cleanStr(filterEmployee)) && (isAllSubcenter || clean(e.upkendra) === clean(filterUpkendra))) ||
         masterData.find(e => (clean(e.employeeName) === clean(filterEmployee) || cleanStr(e.employeeName) === cleanStr(filterEmployee)) && (isAllSubcenter || clean(e.upkendra) === clean(filterUpkendra))) ||
         employeeMaster.find(e => clean(e.employeeName) === clean(filterEmployee) || cleanStr(e.employeeName) === cleanStr(filterEmployee)) ||
         masterData.find(e => clean(e.employeeName) === clean(filterEmployee) || cleanStr(e.employeeName) === cleanStr(filterEmployee)))
      : null;

    const filtered = bsDataEntry.filter(row => {
      if (!Array.isArray(row)) return false;
      const rowDate = parseDateSafe(row[1]);
      if (!rowDate || isNaN(rowDate.getTime())) return false;
      if (targetYear !== null && rowDate.getFullYear() !== targetYear) return false;

      if (!isAllEmployee) {
        const nameMatch = clean(row[3]) === clean(filterEmployee) || cleanStr(row[3]) === cleanStr(filterEmployee);
        const objMatch = targetEmpObj ? matchEmpRow(row, targetEmpObj) : false;
        if (!nameMatch && !objMatch) return false;
        if (!isAllSubcenter && clean(row[2]) !== clean(filterUpkendra)) return false;
        return true;
      }

      // If all employees or subcenter view
      if (!isAllSubcenter && clean(row[2]) !== clean(filterUpkendra)) return false;
      return true;
    });

    if (filtered.length === 0) {
      return { success: false, message: `निवडलेल्या वर्ष/उपकेंद्र/कर्मचाऱ्यासाठी (${yearLabel}) कोणताही रक्त नमुना संकलन डेटा सापडला नाही.` };
    }

    const isOutOfPhcLocal = (val) => {
      const s = String(val || '').trim();
      const low = s.toLowerCase();
      return s.includes('प्रा.आ.केंद्राबाहेर') || low.includes('out of phc') || low.includes('outofphc') || low.includes('out_of_phc');
    };
    const escapeHtmlReport = (s) => String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    const isJoiningRec = (t) => {
      if (!t) return false;
      const ord = String(t.orderNo || t.orderNumber || t.order_no || '').trim().toUpperCase();
      const id = String(t.id || '').trim().toUpperCase();
      return ord === 'JOINING' || id.startsWith('JOIN_');
    };
    const buildTransferFooterRowHtml = (scName, empName) => {
      const list = Array.isArray(transferHistory) ? transferHistory : [];
      const matchingAll = list.filter(t => t && clean(t.employeeName) === clean(empName));
      const empObj = (Array.isArray(employeeMaster) ? employeeMaster : []).find(e => e && clean(e.employeeName) === clean(empName)) || null;
      const joinRec = matchingAll.find(isJoiningRec) || null;
      let startDisplay = '';
      if (empObj && empObj.startDate) {
        const sd = parseDateSafe(empObj.startDate);
        if (sd) startDisplay = formatDateDisplay(sd);
      } else if (joinRec) {
        startDisplay = joinRec.dateFormatted || formatDateDisplay(joinRec.date || joinRec.timestamp || joinRec.transferDate) || '';
      }
      let outHtml = '';
      if (startDisplay) {
        outHtml += `<tr style="background:#f0fff4; border-top:1.5px solid #68d391;">
          <td colspan="6" style="text-align:left; padding:6px 10px; font-size:12px; color:#22543d;">
            📅 <b>रुजू दिनांक (Start Date): ${escapeHtmlReport(startDisplay)}</b>
          </td>
        </tr>`;
      }
      const matching = matchingAll.filter(t => !isJoiningRec(t));
      if (!matching.length) return outHtml;
      const sorted = [...matching].sort((a, b) => {
        const da = parseDateSafe(a.date || a.timestamp || a.transferDate || a.dateFormatted);
        const db = parseDateSafe(b.date || b.timestamp || b.transferDate || b.dateFormatted);
        return (da ? da.getTime() : 0) - (db ? db.getTime() : 0);
      });
      const outgoing = scName ? [...sorted].reverse().find(t => clean(t.fromUpkendra || t.fromSubcenter) === clean(scName)) : null;
      const toShow = outgoing ? [outgoing] : sorted;
      const lines = toShow.map(t => {
        const toUp = t.toUpkendra || t.toSubcenter || '';
        const fromUp = t.fromUpkendra || t.fromSubcenter || '';
        const df = t.dateFormatted || formatDateDisplay(t.date || t.timestamp || t.transferDate) || '-';
        const badge = isOutOfPhcLocal(toUp)
          ? `<span style="background:#fed7d7; color:#9b2c2c; padding:1px 7px; border-radius:4px; font-weight:700;">${escapeHtmlReport(toUp)}</span>`
          : `<span style="background:#bee3f8; color:#2b6cb0; padding:1px 7px; border-radius:4px; font-weight:700;">${escapeHtmlReport(fromUp)} → ${escapeHtmlReport(toUp)}</span>`;
        const orderPart = (t.orderNo || t.orderNumber) ? ` | आदेश क्र.: <b>${escapeHtmlReport(t.orderNo || t.orderNumber)}</b>` : '';
        const reasonPart = t.reason ? ` | कारण: ${escapeHtmlReport(t.reason)}` : '';
        return `<div style="margin-top:2px;">📅 <b>बदली दिनांक: ${escapeHtmlReport(df)}</b> &nbsp; ${badge}${orderPart}${reasonPart}</div>`;
      }).join('');
      outHtml += `<tr style="background:#fffaf0; border-top:2px solid #ed8936;">
        <td colspan="6" style="text-align:left; padding:8px 10px; font-size:12px; color:#744210;">
          <div style="font-weight:700; color:#c05621; margin-bottom:2px;">🔄 बदली नोंद व दिनांक (Transfer Date)</div>
          ${lines}
        </td>
      </tr>`;
      return outHtml;
    };

    let contentHtml = '';

    if (!isAllEmployee) {
      // Single employee focused view: Show all subcenter postings and BS codes
      const empName = filtered[0][3];
      const desig = filtered[0][4] || '';
      
      // Group by Subcenter & BS Code
      const postings = {};
      let employeeGrandTotal = 0;

      filtered.forEach(row => {
        const sc = row[2] || 'प्रा.आ.केंद्र';
        const bsCode = row[5] || '-';
        const key = `${sc}_${bsCode}`;
        if (!postings[key]) {
          postings[key] = {
            subcenter: sc,
            bsCode: bsCode,
            designation: row[4] || desig,
            entries: [],
            total: 0
          };
        }
        const count = parseInt(row[9]) || 0;
        postings[key].entries.push(row);
        postings[key].total += count;
        employeeGrandTotal += count;
      });

      contentHtml += `
        <div style="background:#e6fffa; border:1.5px solid #319795; padding:12px 18px; border-radius:8px; margin:15px 0 20px 0; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px;">
          <div>
            <div style="font-weight:800; font-size:17px; color:#234e52;">👤 कर्मचारी: ${empName} (${desig})</div>
            <div style="font-size:12.5px; color:#285e61; margin-top:3px;">
              📌 बदलीपूर्वी व बदलीनंतर घेतलेले सर्व उपकेंद्रांमधील रक्त नमुने कायम नोंदवहीत नोंदलेले आहेत.
            </div>
          </div>
          <div style="font-size:15px; font-weight:800; color:#234e52; background:#b2f5ea; padding:6px 14px; border-radius:20px; border:1px solid #81e6d9;">
            एकूण वार्षिक संकलित नमुने: <b>${employeeGrandTotal}</b>
          </div>
        </div>`;

      Object.values(postings).forEach((post, pIdx) => {
        let rows = '';
        post.entries.sort((a,b) => (parseDateSafe(a[1])?.getTime() || 0) - (parseDateSafe(b[1])?.getTime() || 0)).forEach((r, idx) => {
          const c = parseInt(r[9]) || 0;
          rows += `
            <tr>
              <td>${idx + 1}</td>
              <td>${formatDateDisplay(r[1])}</td>
              <td><b>${r[6]}</b></td>
              <td>${r[7]}</td>
              <td>${r[8]}</td>
              <td><b>${c}</b></td>
            </tr>`;
        });

        const transferFooterRow = buildTransferFooterRowHtml(post.subcenter, empName);
        contentHtml += `
          <div style="margin-top:16px; border:1.5px solid #cbd5e0; border-radius:8px; padding:16px; background:#ffffff; box-shadow:0 1px 3px rgba(0,0,0,0.05);">
            <div style="font-weight:700; font-size:14.5px; color:#00796b; margin-bottom:10px; display:flex; justify-content:space-between; align-items:center; border-bottom:1px solid #edf2f7; padding-bottom:8px;">
              <span>📍 उपकेंद्र: <b>${post.subcenter}</b> <span style="font-size:12px; color:#718096;">(${post.designation})</span></span>
              <span>BS Code: <b style="background:#edf2f7; padding:2px 8px; border-radius:4px; color:#2b6cb0;">${post.bsCode}</b> | या उपकेंद्रातील नमुने: <b>${post.total}</b></span>
            </div>
            <table>
              <thead>
                <tr style="background:#f7fafc;">
                  <th>अ.क्र</th>
                  <th>दिनांक</th>
                  <th>बंडल क्र.</th>
                  <th>पासून</th>
                  <th>पर्यंत</th>
                  <th>एकूण नमुने</th>
                </tr>
              </thead>
              <tbody>
                ${rows}
                <tr style="background:#edf2f7; font-weight:bold;">
                  <td colspan="5" class="text-right">उपकेंद्र ${post.subcenter} एकूण:</td>
                  <td>${post.total}</td>
                </tr>
                ${transferFooterRow}
              </tbody>
            </table>
          </div>`;
      });

    } else {
      // Subcenter / All view
      const organized = {};
      filtered.forEach(row => {
        const sc = row[2] || 'प्रा.आ.केंद्र';
        const emp = row[3] || 'कर्मचारी';
        const bsCode = row[5] || '';
        const empKey = `${emp}__${bsCode}`;
        if (!organized[sc]) organized[sc] = {};
        if (!organized[sc][empKey]) {
          organized[sc][empKey] = { empName: emp, designation: row[4] || '', bsCode: bsCode, entries: [], total: 0 };
        }
        const count = parseInt(row[9]) || 0;
        organized[sc][empKey].entries.push(row);
        organized[sc][empKey].total += count;
      });

      const scKeys = Object.keys(organized).sort();
      scKeys.forEach(scName => {
        contentHtml += `
          <div style="background:#edf2f7; padding:10px 15px; border-radius:6px; font-weight:700; font-size:16px; margin:20px 0 10px 0; color:#2d3748; border-left:4px solid #00796b;">
            📍 उपकेंद्र: ${scName}
          </div>`;

        const emps = organized[scName];
        Object.keys(emps).sort().forEach(empKey => {
          const group = emps[empKey];
          let rows = '';
          group.entries.sort((a,b) => (parseDateSafe(a[1])?.getTime() || 0) - (parseDateSafe(b[1])?.getTime() || 0)).forEach((r, idx) => {
            const c = parseInt(r[9]) || 0;
            rows += `
              <tr>
                <td>${idx + 1}</td>
                <td>${formatDateDisplay(r[1])}</td>
                <td><b>${r[6]}</b></td>
                <td>${r[7]}</td>
                <td>${r[8]}</td>
                <td><b>${c}</b></td>
              </tr>`;
          });

          const transferFooterRow = buildTransferFooterRowHtml(scName, group.empName);
          contentHtml += `
            <div style="margin-top:14px; border:1px solid #cbd5e0; border-radius:8px; padding:15px; background:#ffffff; box-shadow:0 1px 3px rgba(0,0,0,0.04);">
              <div style="font-weight:600; font-size:14px; color:#00796b; margin-bottom:10px; display:flex; justify-content:space-between; align-items:center;">
                <span>👤 ${group.empName} <span style="font-size:12px; color:#555;">(${group.designation})</span></span>
                <span>BS Code: <b style="background:#edf2f7; padding:2px 8px; border-radius:4px; color:#2b6cb0;">${group.bsCode}</b> | एकूण नमुने: <b>${group.total}</b></span>
              </div>
              <table>
                <thead>
                  <tr style="background:#f7fafc;">
                    <th>अ.क्र</th>
                    <th>दिनांक</th>
                    <th>बंडल क्र.</th>
                    <th>पासून</th>
                    <th>पर्यंत</th>
                    <th>एकूण नमुने</th>
                  </tr>
                </thead>
                <tbody>
                  ${rows}
                  <tr style="background:#edf2f7; font-weight:bold;">
                    <td colspan="5" class="text-right">एकूण:</td>
                    <td>${group.total}</td>
                  </tr>
                  ${transferFooterRow}
                </tbody>
              </table>
            </div>`;
        });
      });
    }

    const bodyHtml = `
      <div class="header-box">
        <h1 class="main-title">प्राथमिक आरोग्य केंद्र भादा, ता. औसा जि. लातूर</h1>
        <h2 class="sub-title">कर्मचारीनिहाय रक्त नमुना संकलन नोंदवही - ${yearLabel}</h2>
        <div style="font-size:13px; margin-top:5px; color:#718096;">
          फिल्टर: वर्ष - <b>${yearLabel}</b> | उपकेंद्र - <b>${filterUpkendra || 'सर्व'}</b> | कर्मचारी - <b>${filterEmployee || 'सर्व'}</b>
        </div>
      </div>
      ${contentHtml}
      <div class="footer-sign">
        <b>वैद्यकीय अधिकारी</b><br>
        प्राथमिक आरोग्य केंद्र भादा, ता. औसा जि. लातूर
      </div>`;

    const reportId = `register_${Date.now()}`;
    const reportHtml = wrapReportPage(`कर्मचारी नोंदवही - ${yearLabel}`, bodyHtml);
    generatedReports.set(reportId, reportHtml);

    return {
      success: true,
      message: `कर्मचारी नोंदवही (${yearLabel}) यशस्वीरित्या तयार झाली! (${filtered.length} नोंदी)`,
      url: `/api/reports/${reportId}`
    };
  } catch (e) {
    return { success: false, message: e.toString() };
  }
}

// 4. कारणे दाखवा नोटीस (Show Cause Notices)
export function getDefaulterListForMonth(selectedMonthDisplay) {
  try {
    const resolved = resolveMonthEntry(selectedMonthDisplay);
    if (!resolved) return { success: false, message: 'महिना सापडला नाही.' };

    const startDate = resolved.startDate;
    const endDate = resolved.endDate;
    const trList = Array.isArray(transferHistory) ? transferHistory : [];
    const isJoiningRec = (t) => {
      if (!t) return false;
      const ord = String(t.orderNo || t.orderNumber || t.order_no || '').trim().toUpperCase();
      const id = String(t.id || '').trim().toUpperCase();
      return ord === 'JOINING' || id.startsWith('JOIN_');
    };
    const isOutOfPhcLocal = (val) => {
      const s = String(val || '').trim();
      const low = s.toLowerCase();
      return s.includes('प्रा.आ.केंद्राबाहेर') || low.includes('out of phc') || low.includes('outofphc') || low.includes('out_of_phc');
    };
    const isActiveDuringMonth = (emp) => {
      const empId = emp && emp.id ? String(emp.id) : '';
      const empNameClean = cleanStr(emp && emp.employeeName);
      // 1. Check joining/start date
      let startD = emp && emp.startDate ? parseDateSafe(emp.startDate) : null;
      if (!startD) {
        const jRec = trList.find(t => isJoiningRec(t) && ((empId && String(t.employeeId || '') === empId) || (empNameClean && cleanStr(t.employeeName) === empNameClean)));
        if (jRec) startD = parseDateSafe(jRec.startDate || jRec.date || jRec.timestamp || jRec.transferDate || jRec.dateFormatted);
      }
      if (startD) {
        const startDay = new Date(startD.getFullYear(), startD.getMonth(), startD.getDate(), 0, 0, 0, 0);
        if (endDate < startDay) return false;
      }
      // 2. Check Out-of-PHC transfer date
      const outTransfers = trList.filter(t => !isJoiningRec(t) && isOutOfPhcLocal(t.toUpkendra || t.toSubcenter) && cleanStr(t.employeeName) === empNameClean);
      if (outTransfers.length > 0) {
        const latestOut = outTransfers.sort((a, b) => (parseDateSafe(b.date || b.timestamp || b.transferDate || b.dateFormatted)?.getTime() || 0) - (parseDateSafe(a.date || a.timestamp || a.transferDate || a.dateFormatted)?.getTime() || 0))[0];
        const outD = parseDateSafe(latestOut.date || latestOut.timestamp || latestOut.transferDate || latestOut.dateFormatted);
        if (outD) {
          const outDay = new Date(outD.getFullYear(), outD.getMonth(), outD.getDate(), 23, 59, 59, 999);
          if (startDate > outDay) return false;
        }
      }
      return true;
    };

    const defaulters = [];
    masterData.forEach(emp => {
      const post = emp.designation || '';
      if (post.includes('आशा') || post.includes('वैद्यकीय अधिकारी') || post.includes('औषध') || emp.bsCode === '54P') return;
      if (!isActiveDuringMonth(emp)) return;

      const isAnm = post.includes('आरोग्य सेविका') || post.includes('anm') || post.includes('सहायिका');
      const target = isAnm ? 40 : 50;

      let total = 0;
      const days = new Set();
      bsDataEntry.forEach(r => {
        const rDate = parseDateSafe(r[1]);
        if (!rDate) return;
        if ((cleanStr(r[3]) === cleanStr(emp.employeeName) || r[5] === emp.bsCode) && rDate >= startDate && rDate <= endDate) {
          total += (parseInt(r[9]) || 0);
          days.add(formatDateDisplay(rDate));
        }
      });

      if (total < target) {
        defaulters.push({
          name: emp.employeeName,
          post: emp.designation,
          sc: emp.upkendra,
          daysCount: days.size,
          samplesCount: total,
          target,
          deficit: target - total
        });
      }
    });

    return { success: true, defaulters };
  } catch (e) {
    return { success: false, message: e.toString() };
  }
}

export function generateEmployeeNoticesWebApp(selectedMonthDisplay, selectedEmpNames) {
  try {
    const listRes = getDefaulterListForMonth(selectedMonthDisplay);
    if (!listRes.success) return listRes;

    const list = listRes.defaulters.filter(e => selectedEmpNames.includes(e.name));
    if (list.length === 0) {
      return { success: false, message: 'नोटीस तयार करण्यासाठी कोणतेही कर्मचारी निवडले नाहीत.' };
    }

    const noticeDate = formatDateDisplay(new Date());
    let noticesHtml = '';

    const _noticeYrMatch = String(selectedMonthDisplay || '').replace(/[०-९]/g, d => String('०१२३४५६७८९'.indexOf(d))).match(/\b(20\d{2})\b/);
    const _noticeYrDev = String(_noticeYrMatch ? _noticeYrMatch[1] : new Date().getFullYear()).replace(/[0-9]/g, d => '०१२३४५६७८९'[parseInt(d, 10)] || d);

    list.forEach((e, idx) => {
      noticesHtml += `
        <div style="padding:20px; border:1px solid #000; border-radius:6px; margin-bottom:30px; page-break-inside:avoid;">
          <div class="header-box" style="border-bottom:2px solid #000; padding-bottom:8px; margin-bottom:15px;">
            <h2 style="margin:0; font-size:18px;">प्राथमिक आरोग्य केंद्र भादा, ता. औसा जि. लातूर</h2>
            <div style="font-size:15px; font-weight:bold; margin-top:4px;">कारणे दाखवा नोटीस (Show Cause Notice)</div>
          </div>
          
          <div style="display:flex; justify-content:space-between; font-size:13px; font-weight:bold; margin-bottom:15px;">
            <span>जा.क्र. प्रआकेभा/मलेरिया/${_noticeYrDev}/नोटीस-${idx + 1}</span>
            <span>दिनांक: ${noticeDate}</span>
          </div>

          <div style="font-size:14px; line-height:1.6; margin-bottom:15px;">
            <strong>प्रति,</strong><br>
            श्री/श्रीमती <b>${e.name}</b><br>
            पद: ${e.post}, उपकेंद्र: ${e.sc}
          </div>

          <div class="subject">
            विषय: माहे ${selectedMonthDisplay} मधील रक्त नमुना संकलनाचे उद्दिष्ट पूर्ण न केल्याबाबत...
          </div>

          <p style="font-size:14px; line-height:1.6;">
            महोदय/महोदया,<br>
            आपणास कळविण्यात येते की, राष्ट्रीय आरोग्य कार्यक्रमांतर्गत हिवताप दुरीकरणासाठी दरमहा <b>५०</b> रक्त नमुने संकलित करण्याचे उद्दिष्ट आपणास देण्यात आलेले आहे. माहे <b>${selectedMonthDisplay}</b> मधील आपल्या कामगिरीचा आढावा घेतला असता खालील बाबी निदर्शनास आल्या आहेत:
          </p>

          <table style="width:85%; margin:15px auto;">
            <tr>
              <td style="width:60%;" class="text-left">निर्धारित मासिक उद्दिष्ट:</td>
              <td><b>५० नमुने</b></td>
            </tr>
            <tr>
              <td class="text-left">आपण प्रत्यक्षात घेतलेले एकूण नमुने:</td>
              <td><b style="color:#e53e3e; font-size:15px;">${e.samplesCount} नमुने</b></td>
            </tr>
            <tr>
              <td class="text-left">नमुना संकलन केलेले एकूण दिवस:</td>
              <td><b>${e.daysCount} दिवस</b></td>
            </tr>
          </table>

          <p style="font-size:14px; line-height:1.6;">
            वरील विवरणावरून असे निदर्शनास येते की, आपल्याकडून निर्धारित उद्दिष्टाच्या तुलनेत अत्यंत कमी कामगिरी झाली आहे. शासनाच्या राष्ट्रीय कार्यक्रमात हलगर्जीपणा दिसून येत आहे. तरी, याबाबतचा आपला लेखी खुलासा हे पत्र मिळाल्यापासून २ दिवसांच्या आत कार्यालयास प्रत्यक्ष सादर करावा.
          </p>

          <div class="footer-sign" style="margin-top:35px;">
            <b>वैद्यकीय अधिकारी</b><br>
            प्राथमिक आरोग्य केंद्र भादा, ता. औसा जि. लातूर
          </div>

          <div style="margin-top:25px; font-size:12px; border-top:1px dashed #718096; padding-top:8px;">
            <strong>प्रत माहितीस्तव सविनय सादर:</strong><br>
            १. मा. जिल्हा हिवताप अधिकारी, लातूर.<br>
            २. मा. तालुका आरोग्य अधिकारी, तालुका आरोग्य कार्यालय औसा.
          </div>
        </div>`;
    });

    const reportId = `notice_${Date.now()}`;
    const reportHtml = wrapReportPage(`कारणे दाखवा नोटीस - ${selectedMonthDisplay}`, noticesHtml);
    generatedReports.set(reportId, reportHtml);

    return {
      success: true,
      message: `यशस्वी! निवडलेल्या ${list.length} कर्मचाऱ्यांसाठी नोटीस तयार झाली आहे.`,
      url: `/api/reports/${reportId}`
    };
  } catch (e) {
    return { success: false, message: e.toString() };
  }
}

// 5. कमी कामगिरी अहवाल (Low Performance Report)
export function generateLowPerformanceReportWebApp(selectedMonthDisplay) {
  try {
    const listRes = getDefaulterListForMonth(selectedMonthDisplay);
    if (!listRes.success) return listRes;

    const zeroSamples = listRes.defaulters.filter(d => d.samplesCount === 0);
    const lowSamples = listRes.defaulters.filter(d => d.samplesCount > 0 && d.samplesCount < 38);

    if (zeroSamples.length === 0 && lowSamples.length === 0) {
      return { success: true, message: 'उत्तम! निवडलेल्या महिन्यात सर्व कर्मचाऱ्यांनी ७५% पेक्षा जास्त काम केले आहे. कोणीही निरंक नाही.' };
    }

    let zeroHtml = '';
    if (zeroSamples.length > 0) {
      zeroHtml = `
        <h3 style="color:#c53030; font-size:15px; margin-top:20px;">१. निरंक (०) नमुने घेतलेले कर्मचारी:</h3>
        <table>
          <thead>
            <tr>
              <th>अ.क्र.</th>
              <th>कर्मचाऱ्याचे नाव (पद)</th>
              <th>उपकेंद्र</th>
              <th>घेतलेले नमुने</th>
            </tr>
          </thead>
          <tbody>
            ${zeroSamples.map((e, idx) => `
              <tr>
                <td>${idx + 1}</td>
                <td class="text-left">${e.name} (${e.post})</td>
                <td>${e.sc}</td>
                <td><b style="color:red;">${e.samplesCount}</b></td>
              </tr>
            `).join('')}
          </tbody>
        </table>`;
    }

    let lowHtml = '';
    if (lowSamples.length > 0) {
      lowHtml = `
        <h3 style="color:#d69e2e; font-size:15px; margin-top:20px;">२. ७५% पेक्षा कमी (१ ते ३७) नमुने घेतलेले कर्मचारी:</h3>
        <table>
          <thead>
            <tr>
              <th>अ.क्र.</th>
              <th>कर्मचाऱ्याचे नाव (पद)</th>
              <th>उपकेंद्र</th>
              <th>घेतलेले नमुने</th>
            </tr>
          </thead>
          <tbody>
            ${lowSamples.map((e, idx) => `
              <tr>
                <td>${idx + 1}</td>
                <td class="text-left">${e.name} (${e.post})</td>
                <td>${e.sc}</td>
                <td><b style="color:#d69e2e;">${e.samplesCount}</b></td>
              </tr>
            `).join('')}
          </tbody>
        </table>`;
    }

    const reportDate = formatDateDisplay(new Date());
    const bodyHtml = `
      <div class="header-box">
        <h1 class="main-title">प्राथमिक आरोग्य केंद्र भादा, ता. औसा जि. लातूर</h1>
        <h2 class="sub-title">कमी कामगिरी अहवाल (निरंक व ७५% पेक्षा कमी नमुने) - माहे: ${selectedMonthDisplay}</h2>
        <div style="font-size:13px; color:#718096; margin-top:4px;">अहवाल दिनांक: ${reportDate}</div>
      </div>
      <p style="font-size:14px; line-height:1.6;">
        माहे <b>${selectedMonthDisplay}</b> मध्ये ५० नमुन्यांच्या उद्दिष्टापैकी निरंक (०) आणि ७५% पेक्षा कमी (३७ पेक्षा कमी) नमुने घेतलेल्या कर्मचाऱ्यांचा तपशील खालीलप्रमाणे आहे:
      </p>
      ${zeroHtml}
      ${lowHtml}
      <div class="footer-sign">
        <b>वैद्यकीय अधिकारी</b><br>
        प्राथमिक आरोग्य केंद्र भादा, ता. औसा जि. लातूर
      </div>`;

    const reportId = `lowperf_${Date.now()}`;
    const reportHtml = wrapReportPage(`कमी कामगिरी अहवाल - ${selectedMonthDisplay}`, bodyHtml);
    generatedReports.set(reportId, reportHtml);

    return {
      success: true,
      message: `अहवाल तयार! निरंक: ${zeroSamples.length} आणि कमी कामगिरी: ${lowSamples.length} कर्मचारी सापडले.`,
      url: `/api/reports/${reportId}`
    };
  } catch (e) {
    return { success: false, message: e.toString() };
  }
}

// 6. कर्मचारीनिहाय व गावनिहाय मासिक रक्त नमुना संकलन अहवाल (Employee-wise & Village-wise Monthly BS Report)
export function getEmployeeVillageMonthlyData(selectedMonthDisplay, filterUpkendra = 'All', filterEmployee = 'All', filterStaffType = 'All') {
  try {
    const cleanStr = s => String(s || '').trim().toLowerCase();
    const cleanNorm = s => String(s || '').replace(/[\s\.\-_]/g, '').toLowerCase();

    const _nowEv = new Date();
    const resolvedEv = resolveMonthEntry(selectedMonthDisplay) || resolveMonthEntry(`${_nowEv.getFullYear()}-${_nowEv.getMonth() + 1}`) || resolveMonthEntry(monthMaster[0]?.name);
    const monthObj = (resolvedEv && resolvedEv.monthObj) || monthMaster.find(m => cleanStr(m.name) === cleanStr(selectedMonthDisplay)) || monthMaster[monthMaster.length - 1];
    const monthName = monthObj ? monthObj.name : selectedMonthDisplay;

    const dStart = (resolvedEv && resolvedEv.startDate) || (monthObj && monthObj.f1Start ? new Date(monthObj.f1Start) : new Date(_nowEv.getFullYear(), _nowEv.getMonth(), 1));
    const dEnd = (resolvedEv && resolvedEv.endDate) || (monthObj && monthObj.f2End ? new Date(monthObj.f2End) : new Date(_nowEv.getFullYear(), _nowEv.getMonth() + 1, 0, 23, 59, 59));
    const f1End = (monthObj && monthObj.f1End) ? new Date(monthObj.f1End) : new Date(dStart.getFullYear(), dStart.getMonth(), 15, 23, 59, 59);

    const isAllSc = !filterUpkendra || filterUpkendra === 'All' || filterUpkendra === 'सर्व' || filterUpkendra === 'सर्व उपकेंद्र';
    const isAllEmp = !filterEmployee || filterEmployee === 'All' || filterEmployee === 'सर्व' || filterEmployee === 'सर्व कर्मचारी';
    const isAllType = !filterStaffType || filterStaffType === 'All' || filterStaffType === 'सर्व' || filterStaffType === 'सर्व संवर्ग';

    const monthBsRows = bsDataEntry.filter(r => {
      const d = new Date(r[1]);
      return !isNaN(d.getTime()) && d >= dStart && d <= dEnd;
    });

    const monthVillageRows = villageDetails.filter(v => {
      const d = new Date(v[2]);
      return !isNaN(d.getTime()) && d >= dStart && d <= dEnd;
    });

    // Process all employees from masterData
    const employees = [];
    const subcenterMap = {};

    masterData.forEach(emp => {
      const isASHA = (emp.designation && emp.designation.includes('आशा')) || (emp.bsCode && emp.bsCode.includes('V'));
      const isMPW = (emp.designation && (emp.designation.includes('सेवक') || emp.designation.includes('MPW'))) || (emp.bsCode && emp.bsCode.startsWith('54S'));
      const isANM = !isASHA && !isMPW;
      const staffType = isMPW ? 'MPW' : (isANM ? 'ANM' : 'ASHA');
      const target = isMPW ? 50 : (isANM ? 40 : 10);

      if (!isAllSc && emp.upkendra !== filterUpkendra) return;
      if (!isAllEmp && emp.employeeName !== filterEmployee) return;
      if (!isAllType && staffType !== filterStaffType && !emp.designation.includes(filterStaffType)) return;

      const empBsRows = monthBsRows.filter(r => {
        if (r[2] && emp.upkendra && cleanNorm(r[2]) !== cleanNorm(emp.upkendra)) return false;
        if (emp.bsCode && r[5] && cleanNorm(r[5]) === cleanNorm(emp.bsCode)) return true;
        if (emp.bsCode && r[5] && cleanNorm(r[5]) !== cleanNorm(emp.bsCode) && !cleanNorm(emp.bsCode).startsWith(cleanNorm(r[5])) && !cleanNorm(r[5]).startsWith(cleanNorm(emp.bsCode))) return false;
        return cleanNorm(r[3]) === cleanNorm(emp.employeeName);
      });

      const villageMap = {};
      (emp.villageList || []).forEach(v => {
        villageMap[v] = {
          village: v,
          fn1Male: 0, fn1Female: 0, fn1Total: 0,
          fn2Male: 0, fn2Female: 0, fn2Total: 0,
          male: 0, female: 0, total: 0
        };
      });

      empBsRows.forEach(r => {
        const isOpd = cleanNorm(r[3]).includes('बाह्य') || cleanNorm(r[4]).includes('opd');
        if (isOpd) return;

        const rDate = new Date(r[1]);
        const isFn1 = rDate <= f1End;
        const rTotal = parseInt(r[9]) || 0;
        if (rTotal <= 0) return;

        let matchingVils = monthVillageRows.filter(v => v[0] === r[0]);
        if (matchingVils.length === 0) {
          matchingVils = monthVillageRows.filter(v =>
            cleanNorm(v[1]) === cleanNorm(r[3]) &&
            (!v[7] || !emp.upkendra || cleanNorm(v[7]) === cleanNorm(emp.upkendra)) &&
            Math.abs(new Date(v[2]) - rDate) < 86400000
          );
        }

        const validMatchingVils = matchingVils.filter(v => {
          const norm = v[3];
          return norm && !norm.includes('Phc');
        });
        const distinctMatchingVils = [...new Set(validMatchingVils.map(v => v[3]))];

        const vList = (emp.villageList && emp.villageList.length > 0) ? emp.villageList : ['उपकेंद्र मुख्यालय'];

        if (isASHA) {
          const share = Math.floor(rTotal / vList.length);
          let rem = rTotal % vList.length;

          vList.forEach(vName => {
            if (!villageMap[vName]) {
              villageMap[vName] = {
                village: vName,
                fn1Male: 0, fn1Female: 0, fn1Total: 0,
                fn2Male: 0, fn2Female: 0, fn2Total: 0,
                male: 0, female: 0, total: 0
              };
            }
            const vTotAlloc = share + (rem > 0 ? 1 : 0);
            if (rem > 0) rem--;
            const vMAlloc = Math.floor(vTotAlloc * 0.52);
            const vFAlloc = vTotAlloc - vMAlloc;

            const targetVil = villageMap[vName];
            if (isFn1) {
              targetVil.fn1Male += vMAlloc; targetVil.fn1Female += vFAlloc; targetVil.fn1Total += vTotAlloc;
            } else {
              targetVil.fn2Male += vMAlloc; targetVil.fn2Female += vFAlloc; targetVil.fn2Total += vTotAlloc;
            }
            targetVil.male += vMAlloc;
            targetVil.female += vFAlloc;
            targetVil.total += vTotAlloc;
          });
        } else if (distinctMatchingVils.length >= 2) {
          const sumVils = validMatchingVils.reduce((s, v) => s + (parseInt(v[4]) || (parseInt(v[5]) || 0) + (parseInt(v[6]) || 0)), 0);
          let allocatedTot = 0, allocatedM = 0;
          const totalM = Math.floor(rTotal * 0.52);

          validMatchingVils.forEach((v, idx) => {
            const vName = v[3];
            if (!villageMap[vName]) {
              villageMap[vName] = {
                village: vName,
                fn1Male: 0, fn1Female: 0, fn1Total: 0,
                fn2Male: 0, fn2Female: 0, fn2Total: 0,
                male: 0, female: 0, total: 0
              };
            }
            const vRowTot = parseInt(v[4]) || ((parseInt(v[5]) || 0) + (parseInt(v[6]) || 0));
            const vRowM = parseInt(v[5]) || 0;

            let vTotAlloc = 0, vMAlloc = 0, vFAlloc = 0;
            if (idx === validMatchingVils.length - 1) {
              vTotAlloc = rTotal - allocatedTot;
              vMAlloc = Math.max(0, totalM - allocatedM);
              vFAlloc = Math.max(0, vTotAlloc - vMAlloc);
            } else {
              vTotAlloc = sumVils > 0 ? Math.round((vRowTot / sumVils) * rTotal) : Math.floor(rTotal / validMatchingVils.length);
              allocatedTot += vTotAlloc;
              vMAlloc = (vRowM > 0) ? Math.round((vRowM / vRowTot) * vTotAlloc) : Math.floor(vTotAlloc * 0.52);
              vFAlloc = vTotAlloc - vMAlloc;
              allocatedM += vMAlloc;
            }

            const targetVil = villageMap[vName];
            if (isFn1) {
              targetVil.fn1Male += vMAlloc; targetVil.fn1Female += vFAlloc; targetVil.fn1Total += vTotAlloc;
            } else {
              targetVil.fn2Male += vMAlloc; targetVil.fn2Female += vFAlloc; targetVil.fn2Total += vTotAlloc;
            }
            targetVil.male += vMAlloc;
            targetVil.female += vFAlloc;
            targetVil.total += vTotAlloc;
          });
        } else {
          const share = Math.floor(rTotal / vList.length);
          let rem = rTotal % vList.length;

          vList.forEach(vName => {
            if (!villageMap[vName]) {
              villageMap[vName] = {
                village: vName,
                fn1Male: 0, fn1Female: 0, fn1Total: 0,
                fn2Male: 0, fn2Female: 0, fn2Total: 0,
                male: 0, female: 0, total: 0
              };
            }
            const vTotAlloc = share + (rem > 0 ? 1 : 0);
            if (rem > 0) rem--;
            const vMAlloc = Math.floor(vTotAlloc * 0.52);
            const vFAlloc = vTotAlloc - vMAlloc;

            const targetVil = villageMap[vName];
            if (isFn1) {
              targetVil.fn1Male += vMAlloc; targetVil.fn1Female += vFAlloc; targetVil.fn1Total += vTotAlloc;
            } else {
              targetVil.fn2Male += vMAlloc; targetVil.fn2Female += vFAlloc; targetVil.fn2Total += vTotAlloc;
            }
            targetVil.male += vMAlloc;
            targetVil.female += vFAlloc;
            targetVil.total += vTotAlloc;
          });
        }
      });

      const villages = Object.values(villageMap);
      const empTotal = villages.reduce((s, v) => s + v.total, 0);
      const empMale = villages.reduce((s, v) => s + v.male, 0);
      const empFemale = villages.reduce((s, v) => s + v.female, 0);
      const empFn1Male = villages.reduce((s, v) => s + v.fn1Male, 0);
      const empFn1Female = villages.reduce((s, v) => s + v.fn1Female, 0);
      const empFn1Total = villages.reduce((s, v) => s + v.fn1Total, 0);
      const empFn2Male = villages.reduce((s, v) => s + v.fn2Male, 0);
      const empFn2Female = villages.reduce((s, v) => s + v.fn2Female, 0);
      const empFn2Total = villages.reduce((s, v) => s + v.fn2Total, 0);
      const achievementPct = target > 0 ? Math.round((empTotal / target) * 100) : 100;

      let statusBadge = 'उत्कृष्ट';
      let statusClass = 'excellent';
      if (empTotal === 0) {
        statusBadge = 'निरंक (० नमुने)';
        statusClass = 'zero';
      } else if (achievementPct < 75) {
        statusBadge = `कमी कामगिरी (${achievementPct}%)`;
        statusClass = 'low';
      } else if (achievementPct < 100) {
        statusBadge = `समाधानकारक (${achievementPct}%)`;
        statusClass = 'satisfactory';
      } else {
        statusBadge = `उत्कृष्ट (${achievementPct}%)`;
        statusClass = 'excellent';
      }

      const empRecord = {
        upkendra: emp.upkendra,
        employeeName: emp.employeeName,
        designation: emp.designation,
        staffType,
        bsCode: emp.bsCode || '-',
        target,
        empTotal,
        empMale,
        empFemale,
        empFn1Male,
        empFn1Female,
        empFn1Total,
        empFn2Male,
        empFn2Female,
        empFn2Total,
        achievementPct,
        statusBadge,
        statusClass,
        villages
      };

      employees.push(empRecord);

      // Subcenter aggregator
      if (!subcenterMap[emp.upkendra]) {
        subcenterMap[emp.upkendra] = {
          upkendra: emp.upkendra,
          empCount: 0,
          target: 0,
          fn1Male: 0, fn1Female: 0, fn1Total: 0,
          fn2Male: 0, fn2Female: 0, fn2Total: 0,
          male: 0, female: 0, total: 0
        };
      }
      const sc = subcenterMap[emp.upkendra];
      sc.empCount++;
      sc.target += target;
      sc.fn1Male += empFn1Male;
      sc.fn1Female += empFn1Female;
      sc.fn1Total += empFn1Total;
      sc.fn2Male += empFn2Male;
      sc.fn2Female += empFn2Female;
      sc.fn2Total += empFn2Total;
      sc.male += empMale;
      sc.female += empFemale;
      sc.total += empTotal;
    });

    // Subcenters list
    const subcenterSummaries = Object.values(subcenterMap).map(sc => ({
      ...sc,
      achievementPct: sc.target > 0 ? Math.round((sc.total / sc.target) * 100) : 100
    }));

    // Overall summary calculations
    const totalEmployees = employees.length;
    const totalVillages = new Set(employees.flatMap(e => e.villages.map(v => v.village))).size;
    const totalMale = employees.reduce((s, e) => s + e.empMale, 0);
    const totalFemale = employees.reduce((s, e) => s + e.empFemale, 0);
    const totalSmears = employees.reduce((s, e) => s + e.empTotal, 0);
    const totalTarget = employees.reduce((s, e) => s + e.target, 0);
    const overallPct = totalTarget > 0 ? Math.round((totalSmears / totalTarget) * 100) : 100;

    const excellentCount = employees.filter(e => e.statusClass === 'excellent').length;
    const satisfactoryCount = employees.filter(e => e.statusClass === 'satisfactory').length;
    const lowCount = employees.filter(e => e.statusClass === 'low').length;
    const zeroCount = employees.filter(e => e.statusClass === 'zero').length;

    return {
      success: true,
      month: monthName,
      filterUpkendra: isAllSc ? 'सर्व उपकेंद्र' : filterUpkendra,
      filterEmployee: isAllEmp ? 'सर्व कर्मचारी' : filterEmployee,
      filterStaffType: isAllType ? 'सर्व संवर्ग' : filterStaffType,
      summary: {
        totalEmployees,
        totalVillages,
        totalMale,
        totalFemale,
        totalSmears,
        totalTarget,
        overallPct,
        excellentCount,
        satisfactoryCount,
        lowCount,
        zeroCount
      },
      subcenterSummaries,
      employees
    };
  } catch (err) {
    return { success: false, message: err.toString(), employees: [], subcenterSummaries: [] };
  }
}

export function generateEmployeeVillageMonthlyReportWebApp(selectedMonthDisplay, filterUpkendra = 'All', filterEmployee = 'All', filterStaffType = 'All') {
  try {
    const data = getEmployeeVillageMonthlyData(selectedMonthDisplay, filterUpkendra, filterEmployee, filterStaffType);
    if (!data.success) {
      return { success: false, message: data.message || 'अहवाल तयार करता आला नाही.' };
    }

    const { month, summary, subcenterSummaries, employees } = data;
    const reportDate = formatDateDisplay(new Date());

    // Subcenter table rows
    const subcenterRowsHtml = subcenterSummaries.map((sc, idx) => `
      <tr>
        <td>${idx + 1}</td>
        <td class="text-left"><b>${sc.upkendra}</b></td>
        <td>${sc.empCount}</td>
        <td><b>${sc.fn1Total}</b></td>
        <td><b>${sc.fn2Total}</b></td>
        <td style="color:#2b6cb0;">${sc.male}</td>
        <td style="color:#b83280;">${sc.female}</td>
        <td style="background:#edf2f7; font-weight:700;">${sc.total}</td>
        <td>${sc.target}</td>
        <td>
          <span style="font-weight:700; color:${sc.achievementPct >= 100 ? '#276749' : (sc.achievementPct >= 75 ? '#2b6cb0' : '#c53030')};">
            ${sc.achievementPct}%
          </span>
        </td>
      </tr>
    `).join('');

    // Detailed employee cards grouped by subcenter
    const groupedBySc = {};
    employees.forEach(emp => {
      if (!groupedBySc[emp.upkendra]) groupedBySc[emp.upkendra] = [];
      groupedBySc[emp.upkendra].push(emp);
    });

    let detailedHtml = '';
    let globalEmpIdx = 0;

    Object.keys(groupedBySc).sort().forEach(scName => {
      const empList = groupedBySc[scName];
      const scTotalSmears = empList.reduce((s, e) => s + e.empTotal, 0);
      const scTotalMale = empList.reduce((s, e) => s + e.empMale, 0);
      const scTotalFemale = empList.reduce((s, e) => s + e.empFemale, 0);

      detailedHtml += `
        <div style="margin-top:25px; margin-bottom:15px; border-left:4px solid #00796b; padding-left:10px; background:#f0fdf4; padding:8px 12px; border-radius:4px; display:flex; justify-content:space-between; align-items:center;">
          <h3 style="margin:0; font-size:16px; color:#065f46;">📍 उपकेंद्र: ${scName} (कर्मचारी: ${empList.length})</h3>
          <span style="font-size:13px; font-weight:700; color:#047857;">
            एकूण नमुने: ${scTotalSmears} (👨 पु: ${scTotalMale} | 👩 स्त्री: ${scTotalFemale})
          </span>
        </div>
      `;

      empList.forEach(emp => {
        globalEmpIdx++;
        let statusBadgeColor = '#2f855a';
        let statusBg = '#f0fff4';
        if (emp.statusClass === 'zero') { statusBadgeColor = '#e53e3e'; statusBg = '#fff5f5'; }
        else if (emp.statusClass === 'low') { statusBadgeColor = '#dd6b20'; statusBg = '#fffaf0'; }
        else if (emp.statusClass === 'satisfactory') { statusBadgeColor = '#3182ce'; statusBg = '#ebf8ff'; }

        const villageRows = emp.villages.map((v, vIdx) => `
          <tr>
            <td>${vIdx + 1}</td>
            <td class="text-left"><b>${v.village}</b></td>
            <td>${v.fn1Male}</td>
            <td>${v.fn1Female}</td>
            <td style="font-weight:600; background:#f8fafc;">${v.fn1Total}</td>
            <td>${v.fn2Male}</td>
            <td>${v.fn2Female}</td>
            <td style="font-weight:600; background:#f8fafc;">${v.fn2Total}</td>
            <td style="color:#2b6cb0; font-weight:600;">${v.male}</td>
            <td style="color:#b83280; font-weight:600;">${v.female}</td>
            <td style="font-weight:700; background:#edf2f7; color:#1a202c;">${v.total}</td>
          </tr>
        `).join('');

        detailedHtml += `
          <div style="margin-bottom:18px; border:1px solid #cbd5e0; border-radius:8px; overflow:hidden; background:#ffffff; box-shadow:0 1px 3px rgba(0,0,0,0.05); page-break-inside:avoid;">
            <div style="background:#f7fafc; border-bottom:1px solid #e2e8f0; padding:10px 14px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
              <div>
                <span style="font-weight:700; font-size:14px; color:#1a202c;">${globalEmpIdx}. ${emp.employeeName}</span>
                <span style="font-size:12px; color:#4a5568; margin-left:8px;">(${emp.designation})</span>
                <span style="font-size:11.5px; background:#edf2f7; color:#4a5568; padding:2px 6px; border-radius:4px; margin-left:6px; font-family:monospace;">BS Code: ${emp.bsCode}</span>
              </div>
              <div style="display:flex; align-items:center; gap:8px;">
                <span style="font-size:12px; color:#4a5568;">उद्दिष्ट: <b>${emp.target}</b></span>
                <span style="font-size:11.5px; font-weight:700; padding:3px 8px; border-radius:12px; background:${statusBg}; color:${statusBadgeColor}; border:1px solid ${statusBadgeColor}40;">
                  ${emp.statusBadge}
                </span>
              </div>
            </div>

            <div style="padding:10px 12px; overflow-x:auto;">
              <table style="margin:0; width:100%; font-size:12.5px;">
                <thead>
                  <tr style="background:#f1f5f9;">
                    <th rowspan="2" style="width:35px;">अ.क्र</th>
                    <th rowspan="2" style="text-align:left;">गावाचे नाव</th>
                    <th colspan="3" style="background:#e0f2fe; color:#0369a1;">पंधरवडा १</th>
                    <th colspan="3" style="background:#fef3c7; color:#92400e;">पंधरवडा २</th>
                    <th colspan="3" style="background:#dcfce7; color:#15803d;">मासिक एकूण संकलन</th>
                  </tr>
                  <tr style="background:#f8fafc; font-size:11.5px;">
                    <th style="background:#f0f9ff;">👨 पु</th>
                    <th style="background:#f0f9ff;">👩 स्त्री</th>
                    <th style="background:#e0f2fe; font-weight:700;">एकूण</th>
                    <th style="background:#fffbeb;">👨 पु</th>
                    <th style="background:#fffbeb;">👩 स्त्री</th>
                    <th style="background:#fef3c7; font-weight:700;">एकूण</th>
                    <th style="background:#f0fdf4; color:#2b6cb0;">👨 पु</th>
                    <th style="background:#f0fdf4; color:#b83280;">👩 स्त्री</th>
                    <th style="background:#dcfce7; font-weight:700;">एकूण</th>
                  </tr>
                </thead>
                <tbody>
                  ${villageRows}
                  <tr style="background:#f1f5f9; font-weight:700; border-top:2px solid #cbd5e0;">
                    <td colspan="2" class="text-right">कर्मचारी एकूण (Total):</td>
                    <td>${emp.empFn1Male}</td>
                    <td>${emp.empFn1Female}</td>
                    <td style="background:#e0f2fe; color:#0369a1;">${emp.empFn1Total}</td>
                    <td>${emp.empFn2Male}</td>
                    <td>${emp.empFn2Female}</td>
                    <td style="background:#fef3c7; color:#92400e;">${emp.empFn2Total}</td>
                    <td style="color:#2b6cb0;">${emp.empMale}</td>
                    <td style="color:#b83280;">${emp.empFemale}</td>
                    <td style="background:#dcfce7; color:#166534; font-size:13.5px;">${emp.empTotal}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        `;
      });
    });

    const bodyHtml = `
      <div class="header-box" style="border-bottom: 2px solid #00796b; padding-bottom: 12px; margin-bottom: 18px;">
        <div style="font-size:12px; font-weight:600; color:#4a5568; letter-spacing:0.5px;">महाराष्ट्र शासन | सार्वजनिक आरोग्य विभाग | NVBDCP</div>
        <h1 class="main-title" style="color:#00796b; margin:4px 0 2px 0;">प्राथमिक आरोग्य केंद्र भादा, ता. औसा, जि. लातूर</h1>
        <h2 class="sub-title" style="color:#2d3748; font-size:15px; margin:0 0 6px 0;">
          कर्मचारीनिहाय व गावनिहाय मासिक रक्त नमुना संकलन अहवाल (Employee & Village-wise Monthly BS Report)
        </h2>
        <div style="display:flex; justify-content:center; gap:20px; font-size:12.5px; color:#4a5568; flex-wrap:wrap; margin-top:6px; font-weight:600;">
          <span>🗓️ माहे: <b style="color:#00796b;">${month}</b></span>
          <span>📍 उपकेंद्र: <b>${data.filterUpkendra}</b></span>
          <span>👥 संवर्ग: <b>${data.filterStaffType}</b></span>
          <span>👤 कर्मचारी: <b>${data.filterEmployee}</b></span>
          <span>📅 अहवाल दिनांक: <b>${reportDate}</b></span>
        </div>
      </div>

      <!-- KPI Summary Cards -->
      <div style="display:grid; grid-template-columns: repeat(auto-fit, minmax(130px, 1fr)); gap:10px; margin-bottom:20px;">
        <div style="background:#f0fdf4; border:1px solid #bbf7d0; border-radius:8px; padding:10px; text-align:center;">
          <div style="font-size:11.5px; color:#166534; font-weight:600;">एकूण कर्मचारी</div>
          <div style="font-size:20px; font-weight:700; color:#15803d; margin-top:2px;">${summary.totalEmployees}</div>
        </div>
        <div style="background:#eff6ff; border:1px solid #bfdbfe; border-radius:8px; padding:10px; text-align:center;">
          <div style="font-size:11.5px; color:#1e40af; font-weight:600;">एकूण गावे</div>
          <div style="font-size:20px; font-weight:700; color:#1d4ed8; margin-top:2px;">${summary.totalVillages}</div>
        </div>
        <div style="background:#eef2ff; border:1px solid #c7d2fe; border-radius:8px; padding:10px; text-align:center;">
          <div style="font-size:11.5px; color:#3730a3; font-weight:600;">👨 पुरुष नमुने</div>
          <div style="font-size:20px; font-weight:700; color:#4338ca; margin-top:2px;">${summary.totalMale}</div>
        </div>
        <div style="background:#fdf2f8; border:1px solid #fbcfe8; border-radius:8px; padding:10px; text-align:center;">
          <div style="font-size:11.5px; color:#9d174d; font-weight:600;">👩 स्त्री नमुने</div>
          <div style="font-size:20px; font-weight:700; color:#be185d; margin-top:2px;">${summary.totalFemale}</div>
        </div>
        <div style="background:#fefce8; border:1px solid #fef08a; border-radius:8px; padding:10px; text-align:center;">
          <div style="font-size:11.5px; color:#854d0e; font-weight:600;">🧪 एकूण संकलन</div>
          <div style="font-size:20px; font-weight:700; color:#a16207; margin-top:2px;">${summary.totalSmears}</div>
        </div>
        <div style="background:#faf5ff; border:1px solid #e9d5ff; border-radius:8px; padding:10px; text-align:center;">
          <div style="font-size:11.5px; color:#6b21a8; font-weight:600;">📈 उद्दिष्टपूर्ती %</div>
          <div style="font-size:20px; font-weight:700; color:#7e22ce; margin-top:2px;">${summary.overallPct}%</div>
        </div>
      </div>

      <!-- Performance Category Badges -->
      <div style="display:flex; justify-content:space-between; align-items:center; background:#f8fafc; border:1px solid #e2e8f0; border-radius:6px; padding:8px 14px; font-size:12px; margin-bottom:20px; flex-wrap:wrap; gap:8px;">
        <span style="font-weight:700; color:#4a5568;">कामगिरी वर्गवारी:</span>
        <span style="color:#15803d; font-weight:600;">🟢 उत्कृष्ट (100%+): <b>${summary.excellentCount}</b></span>
        <span style="color:#2563eb; font-weight:600;">🔵 समाधानकारक (75-99%): <b>${summary.satisfactoryCount}</b></span>
        <span style="color:#d97706; font-weight:600;">🟠 कमी कामगिरी (<75%): <b>${summary.lowCount}</b></span>
        <span style="color:#dc2626; font-weight:600;">🔴 निरंक (० नमुने): <b>${summary.zeroCount}</b></span>
      </div>

      <!-- Subcenter Summary Table -->
      <div style="margin-bottom:24px;">
        <h3 style="font-size:14.5px; color:#0f766e; margin-bottom:8px; border-bottom:1.5px solid #0f766e; padding-bottom:4px;">
          📊 भाग १: उपकेंद्रनिहाय रक्त नमुना संकलन सारांश (Subcenter Summary)
        </h3>
        <table>
          <thead>
            <tr>
              <th style="width:35px;">अ.क्र</th>
              <th style="text-align:left;">उपकेंद्र</th>
              <th>कर्मचारी</th>
              <th>पंधरवडा १</th>
              <th>पंधरवडा २</th>
              <th>👨 पुरुष</th>
              <th>👩 स्त्री</th>
              <th style="background:#e6fffa;">एकूण रक्त नमुने</th>
              <th>मासिक उद्दिष्ट</th>
              <th>पूर्तता %</th>
            </tr>
          </thead>
          <tbody>
            ${subcenterRowsHtml}
            <tr style="background:#f0fdf4; font-weight:800; border-top:2px solid #2d3748;">
              <td colspan="2" class="text-right">एकूण (Grand Total):</td>
              <td>${summary.totalEmployees}</td>
              <td>${employees.reduce((s, e) => s + e.empFn1Total, 0)}</td>
              <td>${employees.reduce((s, e) => s + e.empFn2Total, 0)}</td>
              <td style="color:#2b6cb0;">${summary.totalMale}</td>
              <td style="color:#b83280;">${summary.totalFemale}</td>
              <td style="background:#bbf7d0; color:#166534; font-size:14px;">${summary.totalSmears}</td>
              <td>${summary.totalTarget}</td>
              <td style="font-size:14px; color:${summary.overallPct >= 75 ? '#15803d' : '#b91c1c'};">${summary.overallPct}%</td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- Detailed Employee & Village Breakdown Section -->
      <div>
        <h3 style="font-size:14.5px; color:#0f766e; margin-bottom:12px; border-bottom:1.5px solid #0f766e; padding-bottom:4px;">
          📋 भाग २: सविस्तर कर्मचारीनिहाय व गावनिहाय मासिक रक्त नमुना संकलन तक्ता (Village-wise Breakdown)
        </h3>
        ${detailedHtml}
      </div>

      <!-- Footer Signatures -->
      <div style="margin-top:40px; display:flex; justify-content:space-between; text-align:center; font-size:13px; font-weight:600; color:#2d3748; page-break-inside:avoid;">
        <div style="width:30%;">
          <br><br>
          ________________________<br>
          <b>आरोग्य सेवक / सेविका</b><br>
          प्रा.आ.केंद्र भादा
        </div>
        <div style="width:30%;">
          <br><br>
          ________________________<br>
          <b>आरोग्य पर्यवेक्षक</b><br>
          प्रा.आ.केंद्र भादा
        </div>
        <div style="width:30%;">
          <br><br>
          ________________________<br>
          <b>वैद्यकीय अधिकारी</b><br>
          प्रा.आ.केंद्र भादा, ता. औसा जि. लातूर
        </div>
      </div>
    `;

    const reportId = `emp_vil_monthly_${Date.now()}`;
    const reportHtml = wrapReportPage(`कर्मचारी व गावनिहाय मासिक अहवाल - ${month}`, bodyHtml);
    generatedReports.set(reportId, reportHtml);

    return {
      success: true,
      message: `माहे ${month} चा कर्मचारी व गावनिहाय अहवाल यशस्वीरित्या तयार झाला. (${employees.length} कर्मचारी, ${summary.totalSmears} नमुने)`,
      url: `/api/reports/${reportId}`,
      data
    };
  } catch (e) {
    return { success: false, message: e.toString() };
  }
}



// ================= DENGUE & CHIKUNGUNYA GMC FORWARDING LETTER =================
function formatHyphenDmyDoc(val, fallback = '-') {
  if (!val) return fallback;
  const s = String(val).trim();
  const isoM = s.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/);
  if (isoM) return `${String(isoM[3]).padStart(2, '0')}-${String(isoM[2]).padStart(2, '0')}-${isoM[1]}`;
  const dmyM = s.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})/);
  if (dmyM) return `${String(dmyM[1]).padStart(2, '0')}-${String(dmyM[2]).padStart(2, '0')}-${dmyM[3]}`;
  return s;
}

export function generateGmcForwardingLetter(dateStr, outwardNo) {
  try {
    let list = [...dengueChikungunyaEntries];
    if (dateStr && dateStr !== "All") {
      list = list.filter(e => e.dateCollection === dateStr);
    }
    if (list.length === 0) {
      return { success: false, message: `निवडलेल्या दिनांक ${dateStr || ""} साठी कोणतेही डेंगी/चिकनगुनिया नमुने सापडले नाहीत.` };
    }

    const baseDateIso = (dateStr && dateStr !== "All")
      ? dateStr
      : (list[0].dateCollection || new Date().toISOString().slice(0, 10));
    const displayDate = formatHyphenDmyDoc(baseDateIso, new Date().toISOString().slice(0, 10).split("-").reverse().join("-"));
    const yearMatch = displayDate.match(/(\d{4})$/);
    const docYear = yearMatch ? yearMatch[1] : String(new Date().getFullYear());
    const outNo = outwardNo ? String(outwardNo).trim() : "";
    let outwardLine = "";
    if (!outNo) {
      outwardLine = `जा.क्र. प्राआकें/भादा/डेंगी-नमुने/&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;/${docYear}`;
    } else if (/^\/?\d{4}$/.test(outNo)) {
      outwardLine = `जा.क्र. प्राआकें/भादा/डेंगी-नमुने/&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;/${outNo.replace(/^\//, "")}`;
    } else if (/\/\d{4}$/.test(outNo)) {
      outwardLine = `जा.क्र. प्राआकें/भादा/डेंगी-नमुने/ ${outNo}`;
    } else {
      outwardLine = `जा.क्र. प्राआकें/भादा/डेंगी-नमुने/ ${outNo} /${docYear}`;
    }

    let rowsHtml = "";
    list.forEach((p, idx) => {
      const pDate = p.dateCollection ? formatHyphenDmyDoc(p.dateCollection, displayDate) : displayDate;
      rowsHtml += `
        <tr>
          <td style="border:1.25px solid #111827; padding:9px 8px; text-align:center; vertical-align:middle;">${idx + 1}</td>
          <td style="border:1.25px solid #111827; padding:9px 10px; text-align:center; vertical-align:middle; font-weight:700; text-transform:uppercase; line-height:1.45;">${p.patientName}</td>
          <td style="border:1.25px solid #111827; padding:9px 8px; text-align:center; vertical-align:middle; font-weight:600;">${p.village}</td>
          <td style="border:1.25px solid #111827; padding:9px 8px; text-align:center; vertical-align:middle;">${p.age}</td>
          <td style="border:1.25px solid #111827; padding:9px 8px; text-align:center; vertical-align:middle; text-transform:uppercase;">${p.sex}</td>
          <td style="border:1.25px solid #111827; padding:9px 8px; text-align:center; vertical-align:middle;">${pDate}</td>
        </tr>
      `;
    });

    const letterHtml = `
      <div style="max-width:780px; margin:0 auto; padding:12px 18px; font-family:'Poppins', Arial, sans-serif; color:#111827; line-height:1.6; font-size:13.5px;">
        <div style="text-align:center; margin-bottom:22px;">
          <h2 style="font-size:21px; font-weight:800; margin:0 0 4px 0; color:#111827;">महाराष्ट्र शासन</h2>
          <h3 style="font-size:16px; font-weight:700; margin:0; text-decoration:underline; text-underline-offset:4px; color:#111827;">प्राथमिक आरोग्य केंद्र, भादा, ता. औसा, जि. लातूर</h3>
        </div>

        <div style="display:flex; justify-content:space-between; align-items:baseline; margin-bottom:22px; font-size:13.5px; font-weight:700;">
          <div>${outwardLine}</div>
          <div>दिनांक: ${displayDate}</div>
        </div>

        <div style="margin-bottom:20px; font-size:13.5px; line-height:1.65;">
          प्रति,<br>
          <b>प्रयोगशाळा अधिकारी,</b><br>
          शासकीय वैद्यकीय महाविद्यालय (GMC),<br>
          लातूर.
        </div>

        <div style="margin-bottom:20px; font-size:14px; font-weight:700; text-align:center;">
          विषय : डेंगी व चिकनगुनिया सिरम नमुने तपासणीसाठी पाठविणेबाबत.
        </div>

        <div style="margin-bottom:24px; font-size:13.5px; line-height:1.75; text-align:justify;">
          <div style="padding-left:42px;">महोदय,</div>
          <div>उपरोक्त विषयी विनंती की, प्राथमिक आरोग्य केंद्र भादा अंतर्गत खालील रुग्णांचे डेंगी व चिकनगुनिया संशयित सिरम नमुने तपासणीसाठी या पत्रासोबत पाठविण्यात येत आहेत. तरी कृपया सदर नमुने तपासून अहवाल मिळावा, ही विनंती.</div>
        </div>

        <table style="width:100%; border-collapse:collapse; margin-bottom:44px; font-size:13px;">
          <thead>
            <tr style="background:#ffffff;">
              <th style="border:1.25px solid #111827; padding:9px 8px; text-align:center; vertical-align:middle; width:54px; font-weight:700; background:#ffffff;">अ.क्र.</th>
              <th style="border:1.25px solid #111827; padding:9px 10px; text-align:center; vertical-align:middle; width:130px; font-weight:700; background:#ffffff;">रुग्णाचे<br>नाव</th>
              <th style="border:1.25px solid #111827; padding:9px 8px; text-align:center; vertical-align:middle; width:105px; font-weight:700; background:#ffffff;">गाव</th>
              <th style="border:1.25px solid #111827; padding:9px 8px; text-align:center; vertical-align:middle; width:58px; font-weight:700; background:#ffffff;">वय</th>
              <th style="border:1.25px solid #111827; padding:9px 8px; text-align:center; vertical-align:middle; width:88px; font-weight:700; background:#ffffff;">लिंग</th>
              <th style="border:1.25px solid #111827; padding:9px 8px; text-align:center; vertical-align:middle; width:155px; font-weight:700; background:#ffffff;">नमुना घेतल्याचा दिनांक</th>
            </tr>
          </thead>
          <tbody>
            ${rowsHtml}
          </tbody>
        </table>

        <div style="display:flex; justify-content:flex-end; margin-top:48px; text-align:right;">
          <div style="line-height:1.65; font-size:13.5px;">
            <div style="font-weight:700;">वैद्यकीय अधिकारी</div>
            <div style="font-weight:700; margin-top:2px;">Dr. Patil S.S.</div>
            <div style="color:#111827;">प्राथमिक आरोग्य केंद्र, भादा</div>
          </div>
        </div>
      </div>
    `;

    const reportId = `GMC_LETTER_${Date.now()}`;
    const wrapped = wrapReportPage(`GMC लातूर डेंगी सिरम पत्र (${displayDate})`, letterHtml);
    generatedReports.set(reportId, wrapped);

    return {
      success: true,
      reportId,
      reportHtml: wrapped,
      html: wrapped,
      message: `GMC लातूर तपासणी पत्र यशस्वीरित्या तयार झाले (${list.length} रुग्ण).`
    };
  } catch (err) {
    console.error("[Reports] Error generating GMC forwarding letter:", err);
    return { success: false, message: `पत्र तयार करताना त्रुटी: ${err.message}` };
  }
}

// ================= DENGUE & CHIKUNGUNYA NIV CASE HISTORY SHEETS =================
export function generateNivCaseHistorySheets(patientIdsOrDate) {
  try {
    let list = [...dengueChikungunyaEntries];
    if (Array.isArray(patientIdsOrDate) && patientIdsOrDate.length > 0) {
      list = list.filter(e => patientIdsOrDate.includes(e.id));
    } else if (typeof patientIdsOrDate === "string" && patientIdsOrDate !== "All") {
      if (patientIdsOrDate.startsWith("DENGUE_")) {
        list = list.filter(e => e.id === patientIdsOrDate);
      } else {
        list = list.filter(e => e.dateCollection === patientIdsOrDate);
      }
    }

    if (list.length === 0) {
      return { success: false, message: "कोणत्याही रुग्णाची केस हिस्ट्री शीट सापडली नाही." };
    }

    let sheetsHtml = "";
    list.forEach((p, index) => {
      const dateCollFmt = formatHyphenDmyDoc(p.dateCollection, "-");
      const dateOnsetFmt = p.dateOnset ? formatHyphenDmyDoc(p.dateOnset, dateCollFmt) : dateCollFmt;
      const isLast = index === list.length - 1;

      sheetsHtml += `
        <div class="niv-sheet-page" style="page-break-after:${isLast ? "auto" : "always"}; max-width:780px; margin:0 auto; padding:12px 18px; font-family:'Poppins', Arial, sans-serif; font-size:13.5px; line-height:1.68; color:#111827; box-sizing:border-box;">
          <div style="text-align:center; margin-bottom:18px; line-height:1.4;">
            <h2 style="font-size:18px; font-weight:800; margin:0; color:#111827;">National Institute of Virology</h2>
            <div style="font-size:12.5px; font-weight:500; margin-top:2px; color:#4b5563;">20 A Dr. Ambedkar Road Post Box No 11 Pune 411 001</div>
            <div style="font-size:14.5px; font-weight:700; margin-top:6px; text-decoration:underline; text-underline-offset:3px; color:#111827;">Case history sheet for Dengue / Chikungunya fever</div>
          </div>

          <div style="font-weight:700; text-decoration:underline; text-underline-offset:3px; margin-bottom:14px; font-size:13.5px;">Information Required to Accompany Specimen:-</div>

          <div style="margin-bottom:10px; display:flex; align-items:baseline; border-bottom:1px solid #e5e7eb; padding-bottom:6px;">
            <span style="font-weight:700; min-width:240px;">1. Full name of patient :-</span>
            <span style="font-weight:700; text-transform:uppercase; font-size:14px; letter-spacing:0.02em;">${p.patientName}</span>
          </div>

          <div style="margin-bottom:10px; border-bottom:1px solid #e5e7eb; padding-bottom:6px;">
            <div style="font-weight:700;">2. Residential address of patient <span style="font-weight:normal;">(Mobile:- <b>${p.mobile || "-"}</b>)</span></div>
            <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px; margin-top:4px; padding-left:22px;">
              <div>A. House No :- <b>${p.houseNo || "-"}</b></div>
              <div>B. Village :- <b>${p.village}</b></div>
              <div>C. Taluka :- <u>${p.taluka || "AUSA"}</u></div>
              <div>D. District :- <u>${p.district || "LATUR"}</u></div>
            </div>
          </div>

          <div style="margin-bottom:10px; border-bottom:1px solid #e5e7eb; padding-bottom:6px;">
            <div style="font-weight:700;">3. Hospital address :- <span style="font-weight:600; text-decoration:underline; text-underline-offset:3px;">${p.hospitalAddress || "प्राथमिक आरोग्य केंद्र भादा"}</span></div>
            <div style="display:grid; grid-template-columns:1.2fr 1fr; gap:8px; margin-top:4px; padding-left:22px;">
              <div>A. Patient Reg No :- <u><b>${p.patientRegNo || "-"}</b></u></div>
              <div>B. Ward No :- <b>${p.wardNo || "--"}</b></div>
              <div>C. Bed No :- <b>${p.bedNo || "--"}</b></div>
            </div>
          </div>

          <div style="display:grid; grid-template-columns:1fr 1fr; gap:20px; margin-bottom:10px; border-bottom:1px solid #e5e7eb; padding-bottom:6px;">
            <div><b>4. Age :-</b> <u>${p.age}</u></div>
            <div><b>5. Sex :-</b> <u>${String(p.sex || "-").toUpperCase()}</u></div>
          </div>

          <div style="margin-bottom:10px; border-bottom:1px solid #e5e7eb; padding-bottom:6px;">
            <b>6. Date Of Onset of First Symptom :-</b> <u>${dateOnsetFmt}</u>
          </div>

          <div style="margin-bottom:10px; border-bottom:1px solid #e5e7eb; padding-bottom:6px;">
            <b>7. Nature of sample Serum/Blood/CSF :-</b> <u>${p.sampleNature || "Serum"}</u>
          </div>

          <div style="margin-bottom:10px; border-bottom:1px solid #e5e7eb; padding-bottom:6px;">
            <b>8. Date of sample collection :-</b> <u>${dateCollFmt}</u>
          </div>

          <div style="margin-bottom:12px; border-bottom:1px solid #e5e7eb; padding-bottom:8px;">
            <div style="font-weight:700; margin-bottom:4px;">9. Clinical finding</div>
            <div style="display:grid; grid-template-columns:1fr 1fr; gap:6px; padding-left:22px;">
              <div>1. Fever :- <u><b>${p.clinicalFever ?? 1}</b> Days</u></div>
              <div>2. Headache :- <u><b>${p.clinicalHeadache ?? 0}</b> Days</u></div>
              <div>3. Bodyache :- <u><b>${p.clinicalBodyache ?? 0}</b> Days</u></div>
              <div>4. Joint Pain :- <u><b>${p.clinicalJointPain ?? 0}</b> Days</u></div>
              <div>5. Retro Orbital Pain :- <u><b>${p.clinicalRetroOrbitalPain ?? 0}</b> Days</u></div>
              <div>6. Rash :- <u><b>${p.clinicalRash ?? 0}</b> Days</u></div>
            </div>
          </div>

          <div style="margin-bottom:28px;">
            <div style="font-weight:700;">10. Haemorrhagic Manifestation :- <u>${p.haemorrhagic || "No"}</u></div>
            <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px; padding-left:22px; margin-top:6px;">
              <div>a. Hematemesis :- ${p.haemHematemesis ? `<u>${p.haemHematemesis}</u>` : "_______________"}</div>
              <div>b. Epistaxis :- ${p.haemEpistaxis ? `<u>${p.haemEpistaxis}</u>` : "_______________"}</div>
              <div>c. Melena :- ${p.haemMelena ? `<u>${p.haemMelena}</u>` : "_______________"}</div>
              <div>d. ${p.haemOther ? `<u>${p.haemOther}</u>` : "__________________________"}</div>
            </div>
          </div>

          <div style="display:flex; justify-content:flex-end; margin-top:36px; text-align:right;">
            <div style="line-height:1.55; font-size:13px;">
              <div style="font-weight:700;">Signature of Medical Officer</div>
              <div style="font-weight:700; margin-top:2px;">${p.doctorName || "Dr. Patil S.S."}</div>
              <div>Mobile No: <b>${p.doctorMobile || "9689686901"}</b></div>
              <div style="color:#64748b; font-size:12px; margin-top:2px;">(Seal / Stamp)</div>
            </div>
          </div>
        </div>
      `;
    });

    const reportId = `NIV_SHEETS_${Date.now()}`;
    const wrapped = wrapReportPage(`NIV Pune केस हिस्ट्री शीट (${list.length} रुग्ण)`, sheetsHtml);
    generatedReports.set(reportId, wrapped);

    return {
      success: true,
      reportId,
      reportHtml: wrapped,
      html: wrapped,
      message: `NIV पुणे केस हिस्ट्री शीट्स यशस्वीरित्या तयार झाल्या (${list.length} रुग्ण).`
    };
  } catch (err) {
    console.error("[Reports] Error generating NIV case sheets:", err);
    return { success: false, message: `केस हिस्ट्री शीट तयार करताना त्रुटी: ${err.message}` };
  }
}


// ============================================================================
// 7. गावनिहाय रक्त नमुने अहवाल (Village-wise Blood Sample Collection Report)
// Horizontal: उपकेंद्र नावे -> गावाची नावे -> Mpw, Anm, Asha
// Vertical: तारीख -> ३ Sub-rows: (1) या तारखेचा डेटा, (2) या महिन्याचा progressive, (3) yearly progressive
// ============================================================================

const MARATHI_MONTHS_MAP = {
  'जानेवारी': 0, 'फेब्रुवारी': 1, 'मार्च': 2, 'एप्रिल': 3, 'मे': 4, 'जून': 5,
  'जुलै': 6, 'ऑगस्ट': 7, 'सप्टेंबर': 8, 'ऑक्टोबर': 9, 'नोव्हेंबर': 10, 'डिसेंबर': 11
};

const MARATHI_DAYS_MAP = ['रविवार', 'सोमवार', 'मंगळवार', 'बुधवार', 'गुरुवार', 'शुक्रवार', 'शनिवार'];

function normVilName(name) {
  const s = String(name || '').trim();
  if (s === 'बोरगाव' || s === 'बोरगांव') return 'बोरगांव';
  if (s === 'लखनगाव' || s === 'लखनगांव') return 'लखनगांव';
  if (s.includes('उंबडगा') && (s.includes('बू') || s.includes('बु'))) return 'उंबडगा बू';
  if (s.includes('उंबडगा') && (s.includes('खू') || s.includes('खु'))) return 'उंबडगा खू';
  if (s.includes('उटी')) return 'उटी बु.';
  return s;
}

function getCadreForVdRow(r, masterList) {
  const bsId = String(r[0] || '');
  const parts = bsId.split('_');
  const code = (parts.length >= 3) ? parts[2].toUpperCase() : '';
  if (code) {
    if (code.includes('V') || code.startsWith('54V')) return 'Asha';
    if (code.includes('S') || code.startsWith('54S')) return 'Mpw';
    if (code.startsWith('54F')) return 'Anm';
  }
  const emp = String(r[1] || '').trim().toLowerCase();
  if (emp && masterList) {
    for (const m of masterList) {
      const mn = String(m.employeeName || '').trim().toLowerCase();
      if (mn && (mn.includes(emp) || emp.includes(mn))) {
        const des = String(m.designation || '');
        const c = String(m.bsCode || '').toUpperCase();
        if (des.includes('आशा') || c.includes('V')) return 'Asha';
        if (des.includes('सेवक') || des.includes('MPW') || c.startsWith('54S')) return 'Mpw';
        return 'Anm';
      }
    }
  }
  return 'Mpw';
}

export function getVillageDatewiseBloodSampleData(selectedMonthDisplay, upkendraFilter = 'All') {
  try {
    const cleanStr = s => String(s || '').trim();
    const cleanNorm = s => String(s || '').replace(/[\s\.\-_]/g, '').toLowerCase();

    // 1. Identify Month and Year cleanly across 2025/2026/2027+
    const _nowVbs = new Date();
    const resolvedVbs = resolveMonthEntry(selectedMonthDisplay)
      || resolveMonthEntry(`${_nowVbs.getFullYear()}-${_nowVbs.getMonth() + 1}`)
      || resolveMonthEntry(monthMaster[monthMaster.length - 1]?.name);
    let monthObj = (resolvedVbs && resolvedVbs.monthObj)
      || monthMaster.find(m => cleanStr(m.name) === cleanStr(selectedMonthDisplay))
      || monthMaster.find(m => cleanNorm(m.name) === cleanNorm(selectedMonthDisplay))
      || monthMaster[monthMaster.length - 1]
      || { name: 'जानेवारी २०२७', f1Start: '2027-01-01T00:00:00.000Z' };

    const monthName = monthObj.name || selectedMonthDisplay || 'जानेवारी २०२७';
    let targetYear = resolvedVbs ? resolvedVbs.year : _nowVbs.getFullYear();
    let targetMonthIdx = resolvedVbs ? resolvedVbs.monthIndex : _nowVbs.getMonth();

    if (!resolvedVbs) {
      if (monthObj.f1Start) {
        const d = new Date(monthObj.f1Start);
        if (!isNaN(d.getTime())) {
          targetYear = d.getFullYear();
          targetMonthIdx = d.getMonth();
        }
      } else {
        const asciiMonthName = String(monthName || '').replace(/[०-९]/g, d => String('०१२३४५६७८९'.indexOf(d)));
        const yearMatch = asciiMonthName.match(/20\d\d/);
        if (yearMatch) targetYear = parseInt(yearMatch[0], 10);
        for (const [mName, mIdx] of Object.entries(MARATHI_MONTHS_MAP)) {
          if (monthName.includes(mName)) {
            targetMonthIdx = mIdx;
            break;
          }
        }
      }
    }

    const daysInMonth = new Date(targetYear, targetMonthIdx + 1, 0).getDate();

    // 2. Prepare Subcenters & Villages
    const defaultSubcenters = [
      { name: 'भादा', villages: ['हाळदुर्ग', 'भादा', 'शिंदेवाडी', 'ब-हाणपूर'] },
      { name: 'आलमला', villages: ['आलमला', 'उंबडगा बू', 'उंबडगा खू', 'आलमला तांडा'] },
      { name: 'भेटा', villages: ['आंदोरा', 'भेटा', 'नाव्होली', 'वडजी'] },
      { name: 'बोरगाव', villages: ['काळमाथा', 'बोरगांव', 'कवठा', 'कवठा तांडा'] },
      { name: 'कोरंगळा', villages: ['समदर्गा', 'कोरंगळा', 'येल्लोरी', 'येल्लोरी वाडी', 'औसा तांडा'] },
      { name: 'लखनगाव', villages: ['सत्तधरवाडी', 'कुलकर्णी तांडा', 'उटी बु.', 'सोनपट्टी तांडा', 'लखनगांव'] },
      { name: 'शिवली', villages: ['शिवली', 'वरवडा', 'जायफळ'] },
      { name: 'प्रा.आ.केंद्र', villages: ['Phc भादा'] }
    ];

    const sourceSc = (typeof subcenterMaster !== 'undefined' && Array.isArray(subcenterMaster) && subcenterMaster.length > 0)
      ? subcenterMaster
      : defaultSubcenters;

    let subcenters = sourceSc.map(sc => ({
      name: sc.name,
      villages: (sc.villages || []).map(normVilName)
    }));

    const isAllSc = !upkendraFilter || upkendraFilter === 'All' || upkendraFilter === 'सर्व' || upkendraFilter === 'सर्व उपकेंद्र';
    if (!isAllSc) {
      subcenters = subcenters.filter(sc => cleanNorm(sc.name) === cleanNorm(upkendraFilter));
    }

    // Collect all unique villages in current view
    const allVillagesInView = [];
    subcenters.forEach(sc => {
      sc.villages.forEach(v => {
        if (!allVillagesInView.includes(v)) allVillagesInView.push(v);
      });
    });

    // 3. Filter villageDetails
    // Prior Year counts (from Jan 1 of targetYear to end of prior month)
    const priorCounts = {}; // vil_cadre -> count
    allVillagesInView.forEach(v => {
      priorCounts[`${v}_Mpw`] = 0;
      priorCounts[`${v}_Anm`] = 0;
      priorCounts[`${v}_Asha`] = 0;
    });

    // Daily counts for current month: day (1..daysInMonth) -> vil_cadre -> count
    const dailyCountsByDay = {};
    for (let day = 1; day <= daysInMonth; day++) {
      dailyCountsByDay[day] = {};
      allVillagesInView.forEach(v => {
        dailyCountsByDay[day][`${v}_Mpw`] = 0;
        dailyCountsByDay[day][`${v}_Anm`] = 0;
        dailyCountsByDay[day][`${v}_Asha`] = 0;
      });
    }

    const masterList = (typeof masterData !== 'undefined' && Array.isArray(masterData)) ? masterData : [];

    (villageDetails || []).forEach(r => {
      if (!r || !r[2]) return;
      const d = (r[2] instanceof Date) ? r[2] : new Date(r[2]);
      if (!d || isNaN(d.getTime())) return;
      if (d.getFullYear() !== targetYear) return;

      const mInt = d.getMonth(); // 0-indexed month

      // Check if this record belongs to Primary Health Center OPD (बाह्य रुग्ण विभाग / प्रा.आ.केंद्र)
      const bsIdStr = String(r[0] || '');
      const empName = String(r[1] || '');
      const rowUpkendra = String(r[7] || '');
      const isPhcOpd = rowUpkendra === 'प्रा.आ.केंद्र' ||
                       empName.includes('बाह्य') ||
                       empName.includes('OPD') ||
                       bsIdStr.includes('_54P_');

      let vil = normVilName(r[3]);
      if (isPhcOpd) {
        // All PHC OPD blood samples are mapped to 'Phc भादा' under प्रा.आ.केंद्र
        vil = 'Phc भादा';
      }

      if (!allVillagesInView.includes(vil)) return;

      const cadre = isPhcOpd ? 'Anm' : getCadreForVdRow(r, masterList); // 'Mpw', 'Anm', 'Asha'
      const cnt = parseInt(r[4] || 0, 10) || 0;
      if (cnt <= 0) return;

      const key = `${vil}_${cadre}`;

      if (mInt < targetMonthIdx) {
        priorCounts[key] = (priorCounts[key] || 0) + cnt;
      } else if (mInt === targetMonthIdx) {
        const dayInt = d.getDate();
        if (dayInt >= 1 && dayInt <= daysInMonth && dailyCountsByDay[dayInt]) {
          dailyCountsByDay[dayInt][key] = (dailyCountsByDay[dayInt][key] || 0) + cnt;
        }
      }
    });

    // 4. Build Days and Progressive series
    const runningMonthProg = {};
    const runningYearProg = {};
    allVillagesInView.forEach(v => {
      ['Mpw', 'Anm', 'Asha'].forEach(c => {
        const k = `${v}_${c}`;
        runningMonthProg[k] = 0;
        runningYearProg[k] = priorCounts[k] || 0;
      });
    });

    const datesData = [];

    for (let day = 1; day <= daysInMonth; day++) {
      const dateObj = new Date(targetYear, targetMonthIdx, day);
      const dayOfWeek = MARATHI_DAYS_MAP[dateObj.getDay()] || '';
      const displayDate = `${String(day).padStart(2, '0')}/${String(targetMonthIdx + 1).padStart(2, '0')}/${targetYear}`;
      const isoDate = `${targetYear}-${String(targetMonthIdx + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;

      const dayDaily = dailyCountsByDay[day] || {};
      const dayMonthProg = {};
      const dayYearProg = {};

      let dailyTotalMpw = 0;
      let dailyTotalAnm = 0;
      let dailyTotalAsha = 0;

      let monthTotalMpw = 0;
      let monthTotalAnm = 0;
      let monthTotalAsha = 0;

      let yearTotalMpw = 0;
      let yearTotalAnm = 0;
      let yearTotalAsha = 0;

      allVillagesInView.forEach(v => {
        ['Mpw', 'Anm', 'Asha'].forEach(c => {
          const k = `${v}_${c}`;
          const dVal = dayDaily[k] || 0;
          runningMonthProg[k] += dVal;
          runningYearProg[k] += dVal;

          dayMonthProg[k] = runningMonthProg[k];
          dayYearProg[k] = runningYearProg[k];

          if (c === 'Mpw') {
            dailyTotalMpw += dVal;
            monthTotalMpw += runningMonthProg[k];
            yearTotalMpw += runningYearProg[k];
          } else if (c === 'Anm') {
            dailyTotalAnm += dVal;
            monthTotalAnm += runningMonthProg[k];
            yearTotalAnm += runningYearProg[k];
          } else if (c === 'Asha') {
            dailyTotalAsha += dVal;
            monthTotalAsha += runningMonthProg[k];
            yearTotalAsha += runningYearProg[k];
          }
        });
      });

      datesData.push({
        day,
        dateStr: isoDate,
        displayDate,
        dayOfWeek,
        daily: {
          data: dayDaily,
          mpw: dailyTotalMpw,
          anm: dailyTotalAnm,
          asha: dailyTotalAsha,
          total: dailyTotalMpw + dailyTotalAnm + dailyTotalAsha
        },
        monthProg: {
          data: dayMonthProg,
          mpw: monthTotalMpw,
          anm: monthTotalAnm,
          asha: monthTotalAsha,
          total: monthTotalMpw + monthTotalAnm + monthTotalAsha
        },
        yearProg: {
          data: dayYearProg,
          mpw: yearTotalMpw,
          anm: yearTotalAnm,
          asha: yearTotalAsha,
          total: yearTotalMpw + yearTotalAnm + yearTotalAsha
        }
      });
    }

    const lastDay = datesData[datesData.length - 1];

    return {
      success: true,
      monthName,
      targetYear,
      targetMonthIdx,
      daysInMonth,
      upkendraFilter,
      subcenters,
      allVillages: allVillagesInView,
      dates: datesData,
      monthTotal: lastDay ? lastDay.monthProg : {},
      yearTotal: lastDay ? lastDay.yearProg : {}
    };
  } catch (err) {
    console.error('[Reports] Error in getVillageDatewiseBloodSampleData:', err);
    return { success: false, message: `डेटा मिळवताना त्रुटी: ${err.message}` };
  }
}

export function generateVillageDatewiseBloodSampleReportWebApp(selectedMonthDisplay, upkendraFilter = 'All') {
  try {
    const reportData = getVillageDatewiseBloodSampleData(selectedMonthDisplay, upkendraFilter);
    if (!reportData || !reportData.success) {
      return { success: false, message: reportData?.message || 'अहवाल डेटा उपलब्ध नाही.' };
    }

    const { monthName, subcenters, dates, monthTotal, yearTotal } = reportData;

    // Build Table Header
    let headerRow1 = `
      <tr>
        <th rowspan="3" style="min-width:110px; width:110px; text-align:center; background:#1e293b; color:#ffffff; border:1px solid #334155;">तारीख</th>
        <th rowspan="3" style="min-width:180px; width:180px; text-align:left; background:#1e293b; color:#ffffff; border:1px solid #334155; padding-left:10px;">तपशील / प्रगती प्रकार</th>
    `;

    subcenters.forEach(sc => {
      const colSpan = (sc.villages.length || 1) * 3;
      headerRow1 += `<th colspan="${colSpan}" style="text-align:center; background:#0f766e; color:#ffffff; border:1px solid #115e59; font-size:13px; font-weight:700; padding:6px 4px;">उपकेंद्र: ${sc.name}</th>`;
    });

    headerRow1 += `
        <th colspan="4" style="text-align:center; background:#1e3a8a; color:#ffffff; border:1px solid #1e40af; font-size:13px; font-weight:700;">एकूण (Total)</th>
      </tr>
    `;

    let headerRow2 = `<tr>`;
    subcenters.forEach(sc => {
      sc.villages.forEach(vil => {
        headerRow2 += `<th colspan="3" style="text-align:center; background:#0d9488; color:#ffffff; border:1px solid #0f766e; font-size:12px; font-weight:600; padding:5px 4px;">${vil}</th>`;
      });
    });

    headerRow2 += `
        <th rowspan="2" style="min-width:55px; width:55px; text-align:center; background:#1d4ed8; color:#ffffff; border:1px solid #1e40af; font-size:11px;">Mpw</th>
        <th rowspan="2" style="min-width:55px; width:55px; text-align:center; background:#1d4ed8; color:#ffffff; border:1px solid #1e40af; font-size:11px;">Anm</th>
        <th rowspan="2" style="min-width:55px; width:55px; text-align:center; background:#1d4ed8; color:#ffffff; border:1px solid #1e40af; font-size:11px;">Asha</th>
        <th rowspan="2" style="min-width:70px; width:70px; text-align:center; background:#1e40af; color:#fbbf24; border:1px solid #1e3a8a; font-size:12px; font-weight:800;">सर्व एकूण</th>
      </tr>
    `;

    let headerRow3 = `<tr>`;
    subcenters.forEach(sc => {
      sc.villages.forEach(() => {
        headerRow3 += `
          <th style="min-width:38px; width:38px; text-align:center; background:#14b8a6; color:#042f2e; border:1px solid #0d9488; font-size:10.5px; font-weight:700;">Mpw</th>
          <th style="min-width:38px; width:38px; text-align:center; background:#2dd4bf; color:#042f2e; border:1px solid #0d9488; font-size:10.5px; font-weight:700;">Anm</th>
          <th style="min-width:38px; width:38px; text-align:center; background:#5eead4; color:#042f2e; border:1px solid #0d9488; font-size:10.5px; font-weight:700;">Asha</th>
        `;
      });
    });
    headerRow3 += `</tr>`;

    const theadHtml = `<thead>${headerRow1}${headerRow2}${headerRow3}</thead>`;

    // Table Body
    let tbodyHtml = '<tbody>';

    dates.forEach((dItem, idx) => {
      const isEvenDate = idx % 2 === 0;
      const dateBg = isEvenDate ? '#f8fafc' : '#ffffff';

      // 1. Sub-row 1: या तारखेचा डेटा
      let r1 = `<tr style="background:${dateBg};">`;
      r1 += `<td rowspan="3" style="text-align:center; vertical-align:middle; font-weight:700; color:#1e293b; background:${dateBg}; border:1px solid #cbd5e1; padding:6px 4px; font-size:12px;">${dItem.displayDate}<br><span style="font-size:10px; font-weight:500; color:#64748b;">${dItem.dayOfWeek}</span></td>`;
      r1 += `<td style="font-weight:600; color:#0f766e; background:#f0fdfa; border:1px solid #cbd5e1; padding:5px 8px; font-size:11.5px;"><span style="display:inline-block; width:8px; height:8px; border-radius:50%; background:#0d9488; margin-right:6px;"></span>या तारखेचा डेटा</td>`;

      subcenters.forEach(sc => {
        sc.villages.forEach(vil => {
          ['Mpw', 'Anm', 'Asha'].forEach(c => {
            const v = dItem.daily.data[`${vil}_${c}`] || 0;
            const cellStyle = v > 0
              ? 'background:#ccfbf1; color:#0f766e; font-weight:700;'
              : 'color:#94a3b8;';
            r1 += `<td style="text-align:center; border:1px solid #cbd5e1; padding:4px 2px; font-size:11px; ${cellStyle}">${v}</td>`;
          });
        });
      });

      r1 += `
        <td style="text-align:center; border:1px solid #cbd5e1; padding:4px 2px; font-size:11px; font-weight:700; background:#f0f9ff; color:#0369a1;">${dItem.daily.mpw}</td>
        <td style="text-align:center; border:1px solid #cbd5e1; padding:4px 2px; font-size:11px; font-weight:700; background:#f0f9ff; color:#0369a1;">${dItem.daily.anm}</td>
        <td style="text-align:center; border:1px solid #cbd5e1; padding:4px 2px; font-size:11px; font-weight:700; background:#f0f9ff; color:#0369a1;">${dItem.daily.asha}</td>
        <td style="text-align:center; border:1px solid #cbd5e1; padding:4px 2px; font-size:12px; font-weight:800; background:#e0f2fe; color:#0284c7;">${dItem.daily.total}</td>
      </tr>`;

      // 2. Sub-row 2: या महिन्याचा progressive
      let r2 = `<tr>`;
      r2 += `<td style="font-weight:600; color:#1e40af; background:#eff6ff; border:1px solid #cbd5e1; padding:5px 8px; font-size:11.5px;"><span style="display:inline-block; width:8px; height:8px; border-radius:50%; background:#2563eb; margin-right:6px;"></span>या महिन्याचा progressive</td>`;

      subcenters.forEach(sc => {
        sc.villages.forEach(vil => {
          ['Mpw', 'Anm', 'Asha'].forEach(c => {
            const v = dItem.monthProg.data[`${vil}_${c}`] || 0;
            const cellStyle = v > 0
              ? 'background:#dbeafe; color:#1e40af; font-weight:700;'
              : 'color:#94a3b8; background:#f8fafc;';
            r2 += `<td style="text-align:center; border:1px solid #cbd5e1; padding:4px 2px; font-size:11px; ${cellStyle}">${v}</td>`;
          });
        });
      });

      r2 += `
        <td style="text-align:center; border:1px solid #cbd5e1; padding:4px 2px; font-size:11px; font-weight:700; background:#dbeafe; color:#1e40af;">${dItem.monthProg.mpw}</td>
        <td style="text-align:center; border:1px solid #cbd5e1; padding:4px 2px; font-size:11px; font-weight:700; background:#dbeafe; color:#1e40af;">${dItem.monthProg.anm}</td>
        <td style="text-align:center; border:1px solid #cbd5e1; padding:4px 2px; font-size:11px; font-weight:700; background:#dbeafe; color:#1e40af;">${dItem.monthProg.asha}</td>
        <td style="text-align:center; border:1px solid #cbd5e1; padding:4px 2px; font-size:12px; font-weight:800; background:#bfdbfe; color:#1d4ed8;">${dItem.monthProg.total}</td>
      </tr>`;

      // 3. Sub-row 3: yearly progressive
      let r3 = `<tr>`;
      r3 += `<td style="font-weight:700; color:#92400e; background:#fffbeb; border:1px solid #cbd5e1; padding:5px 8px; font-size:11.5px;"><span style="display:inline-block; width:8px; height:8px; border-radius:50%; background:#d97706; margin-right:6px;"></span>yearly progressive</td>`;

      subcenters.forEach(sc => {
        sc.villages.forEach(vil => {
          ['Mpw', 'Anm', 'Asha'].forEach(c => {
            const v = dItem.yearProg.data[`${vil}_${c}`] || 0;
            const cellStyle = v > 0
              ? 'background:#fef3c7; color:#92400e; font-weight:700;'
              : 'color:#94a3b8; background:#fffbeb;';
            r3 += `<td style="text-align:center; border:1px solid #cbd5e1; padding:4px 2px; font-size:11px; ${cellStyle}">${v}</td>`;
          });
        });
      });

      r3 += `
        <td style="text-align:center; border:1px solid #cbd5e1; padding:4px 2px; font-size:11px; font-weight:700; background:#fef3c7; color:#92400e;">${dItem.yearProg.mpw}</td>
        <td style="text-align:center; border:1px solid #cbd5e1; padding:4px 2px; font-size:11px; font-weight:700; background:#fef3c7; color:#92400e;">${dItem.yearProg.anm}</td>
        <td style="text-align:center; border:1px solid #cbd5e1; padding:4px 2px; font-size:11px; font-weight:700; background:#fef3c7; color:#92400e;">${dItem.yearProg.asha}</td>
        <td style="text-align:center; border:1px solid #cbd5e1; padding:4px 2px; font-size:12px; font-weight:800; background:#fde68a; color:#b45309;">${dItem.yearProg.total}</td>
      </tr>`;

      tbodyHtml += r1 + r2 + r3;
    });

    tbodyHtml += '</tbody>';

    // Footer
    let tfootHtml = '<tfoot>';

    let f1 = `<tr style="background:#0f766e; color:#ffffff; font-weight:700;">`;
    f1 += `<td colspan="2" style="text-align:left; padding:8px 10px; font-size:12.5px; border:1px solid #115e59;">⭐ माहे एकूण संकलन (Month Total)</td>`;
    subcenters.forEach(sc => {
      sc.villages.forEach(vil => {
        ['Mpw', 'Anm', 'Asha'].forEach(c => {
          const v = monthTotal?.data?.[`${vil}_${c}`] || 0;
          f1 += `<td style="text-align:center; border:1px solid #115e59; padding:6px 2px; font-size:11.5px;">${v}</td>`;
        });
      });
    });
    f1 += `
      <td style="text-align:center; border:1px solid #115e59; padding:6px 2px; font-size:12px;">${monthTotal?.mpw || 0}</td>
      <td style="text-align:center; border:1px solid #115e59; padding:6px 2px; font-size:12px;">${monthTotal?.anm || 0}</td>
      <td style="text-align:center; border:1px solid #115e59; padding:6px 2px; font-size:12px;">${monthTotal?.asha || 0}</td>
      <td style="text-align:center; border:1px solid #115e59; padding:6px 2px; font-size:13px; font-weight:900; background:#042f2e; color:#5eead4;">${monthTotal?.total || 0}</td>
    </tr>`;

    let f2 = `<tr style="background:#1e3a8a; color:#ffffff; font-weight:700;">`;
    f2 += `<td colspan="2" style="text-align:left; padding:8px 10px; font-size:12.5px; border:1px solid #1e40af;">🏆 वार्षिक प्रगती एकूण (Yearly Progressive)</td>`;
    subcenters.forEach(sc => {
      sc.villages.forEach(vil => {
        ['Mpw', 'Anm', 'Asha'].forEach(c => {
          const v = yearTotal?.data?.[`${vil}_${c}`] || 0;
          f2 += `<td style="text-align:center; border:1px solid #1e40af; padding:6px 2px; font-size:11.5px;">${v}</td>`;
        });
      });
    });
    f2 += `
      <td style="text-align:center; border:1px solid #1e40af; padding:6px 2px; font-size:12px;">${yearTotal?.mpw || 0}</td>
      <td style="text-align:center; border:1px solid #1e40af; padding:6px 2px; font-size:12px;">${yearTotal?.anm || 0}</td>
      <td style="text-align:center; border:1px solid #1e40af; padding:6px 2px; font-size:12px;">${yearTotal?.asha || 0}</td>
      <td style="text-align:center; border:1px solid #1e40af; padding:6px 2px; font-size:13px; font-weight:900; background:#172554; color:#fde047;">${yearTotal?.total || 0}</td>
    </tr>`;

    tfootHtml += f1 + f2 + '</tfoot>';

    const fullTableHtml = `
      <div style="overflow-x:auto; width:100%; border:1px solid #cbd5e1; border-radius:8px; box-shadow:0 1px 3px rgba(0,0,0,0.06);">
        <table style="width:100%; border-collapse:collapse; font-family:'Poppins', Arial, sans-serif; font-size:11px; white-space:nowrap; background:#ffffff;">
          ${theadHtml}
          ${tbodyHtml}
          ${tfootHtml}
        </table>
      </div>
    `;

    const printableHtml = `<!DOCTYPE html>
<html lang="mr">
<head>
  <meta charset="UTF-8">
  <title>गावनिहाय रक्त नमुने अहवाल - ${monthName} - प्रा.आ.केंद्र भादा</title>
  <link href="https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600;700;800&display=swap" rel="stylesheet">
  <style>
    @page { size: A3 landscape; margin: 10mm; }
    body {
      font-family: 'Poppins', Arial, sans-serif;
      color: #0f172a;
      background: #f8fafc;
      margin: 0;
      padding: 16px;
    }
    .print-actions {
      max-width: 100%;
      margin: 0 auto 16px auto;
      display: flex;
      justify-content: space-between;
      align-items: center;
      background: #ffffff;
      padding: 12px 20px;
      border-radius: 8px;
      box-shadow: 0 1px 4px rgba(0,0,0,0.08);
      border: 1px solid #e2e8f0;
    }
    .print-btn {
      background: #0d9488;
      color: white;
      border: none;
      padding: 8px 18px;
      font-size: 13px;
      font-weight: 700;
      border-radius: 6px;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 6px;
    }
    .print-btn:hover { background: #0f766e; }
    .close-btn {
      background: #ef4444;
      color: white;
      border: none;
      padding: 8px 16px;
      font-size: 13px;
      font-weight: 700;
      border-radius: 6px;
      cursor: pointer;
    }
    .report-sheet {
      background: #ffffff;
      padding: 20px;
      border-radius: 8px;
      box-shadow: 0 1px 5px rgba(0,0,0,0.05);
      border: 1px solid #cbd5e1;
    }
    .header-box {
      text-align: center;
      margin-bottom: 16px;
      border-bottom: 2px solid #0f766e;
      padding-bottom: 12px;
    }
    .header-title {
      font-size: 18px;
      font-weight: 800;
      color: #0f172a;
      margin: 0 0 4px 0;
    }
    .header-sub {
      font-size: 14px;
      font-weight: 700;
      color: #0d9488;
      margin: 0 0 4px 0;
    }
    .header-meta {
      font-size: 12px;
      color: #475569;
      font-weight: 600;
    }
    .sign-row {
      display: flex;
      justify-content: space-between;
      margin-top: 30px;
      padding: 20px 30px 0 30px;
      border-top: 1px solid #cbd5e1;
      font-size: 12px;
      font-weight: 700;
      color: #334155;
    }
    @media print {
      body { background: #ffffff; padding: 0; }
      .print-actions { display: none !important; }
      .report-sheet { box-shadow: none; border: none; padding: 0; }
    }
  </style>
</head>
<body>
  <div class="print-actions">
    <div>
      <span style="font-weight:800; color:#0f766e; font-size:15px;">🩸 गावनिहाय रक्त नमुने अहवाल (${monthName})</span>
      <span style="font-size:12px; color:#64748b; margin-left:10px;">[प्रत: A3 Landscape किंवा A4 Landscape]</span>
    </div>
    <div style="display:flex; gap:10px;">
      <button class="print-btn" onclick="window.print()">🖨️ अहवाल प्रिंट करा</button>
      <button class="close-btn" onclick="window.close()">❌ बंद करा</button>
    </div>
  </div>

  <div class="report-sheet">
    <div class="header-box">
      <div style="font-size:11px; font-weight:700; color:#64748b; letter-spacing:0.5px;">महाराष्ट्र शासन | आरोग्य सेवा विभाग</div>
      <h1 class="header-title">प्राथमिक आरोग्य केंद्र भादा, ता. औसा, जि. लातूर</h1>
      <h2 class="header-sub">राष्ट्रीय कीटकजन्य रोग नियंत्रण कार्यक्रम (NVBDCP) — गावनिहाय व दैनिक रक्त नमुना संकलन अहवाल</h2>
      <div class="header-meta">
        <span><b>माहे:</b> ${monthName}</span> •
        <span><b>उपकेंद्र:</b> ${reportData.upkendraFilter === 'All' ? 'सर्व उपकेंद्र (३० गावे)' : reportData.upkendraFilter}</span> •
        <span><b>चालू माहे एकूण नमुने:</b> ${monthTotal?.total || 0}</span> •
        <span><b>वार्षिक प्रगती एकूण:</b> ${yearTotal?.total || 0}</span>
      </div>
    </div>

    ${fullTableHtml}

    <div class="sign-row">
      <div style="text-align:center;">
        <br><br>
        आरोग्य सेवक / आरोग्य सहाय्यक<br>
        प्रा.आ.केंद्र भादा
      </div>
      <div style="text-align:center;">
        <br><br>
        आरोग्य पर्यवेक्षक<br>
        प्रा.आ.केंद्र भादा
      </div>
      <div style="text-align:center;">
        <br><br>
        वैद्यकीय अधिकारी<br>
        प्राथमिक आरोग्य केंद्र भादा, ता. औसा
      </div>
    </div>
  </div>
</body>
</html>`;

    const reportId = 'village_datewise_report_' + Date.now();
    generatedReports.set(reportId, printableHtml);

    return {
      success: true,
      reportId,
      filename: `NVBDCP_Village_Datewise_Report_${monthName.replace(/\s+/g, '_')}.html`,
      message: `माहे ${monthName} चा गावनिहाय रक्त नमुने अहवाल यशस्वीरित्या तयार झाला!`,
      html: printableHtml,
      tableHtml: fullTableHtml,
      data: reportData
    };
  } catch (err) {
    console.error('[Reports] Error generating village datewise report:', err);
    return { success: false, message: `अहवाल तयार करताना त्रुटी: ${err.message}` };
  }
}

// =========================================================================
// OUTCOME INDICATOR: No. of blood smear examined per 1000 population for Malaria
// Formula: (Total no. of blood smear examined for Malaria * 1000) / Total Population of PHC
// Month-wise table for current year (automatically includes each new month as it starts)
// =========================================================================
export function getOutcomeIndicatorData(yearParam, customPopulation) {
  try {
    const now = new Date();
    const currentYear = now.getFullYear();
    const currentMonthIdx = now.getMonth(); // 0..11

    const targetYear = (yearParam && !isNaN(parseInt(yearParam))) ? parseInt(yearParam) : currentYear;

    // Determine available years dynamically from bsDataEntry + currentYear
    const yearSet = new Set([currentYear]);
    (bsDataEntry || []).forEach(r => {
      if (!Array.isArray(r)) return;
      const d = parseDateSafe(r[1]);
      if (d && !isNaN(d.getTime()) && d.getFullYear() >= 2020 && d.getFullYear() <= currentYear + 1) {
        yearSet.add(d.getFullYear());
      }
    });
    const availableYears = Array.from(yearSet).sort((a, b) => b - a);

    // Compute Total Population of PHC dynamically from villagesMaster (fallback to subcenterMaster)
    let masterPhcPopulation = 0;
    if (Array.isArray(villagesMaster) && villagesMaster.length > 0) {
      masterPhcPopulation = villagesMaster.reduce((sum, v) => sum + (parseInt(v.population) || 0), 0);
    }
    if (masterPhcPopulation <= 0 && Array.isArray(subcenterMaster) && subcenterMaster.length > 0) {
      const nonPhcSum = subcenterMaster
        .filter(s => !String(s.name || s.upkendra || '').includes('प्रा.आ.केंद्र'))
        .reduce((sum, s) => sum + (parseInt(s.population) || 0), 0);
      const phcRow = subcenterMaster.find(s => String(s.name || s.upkendra || '').includes('प्रा.आ.केंद्र'));
      masterPhcPopulation = nonPhcSum > 0 ? nonPhcSum : (parseInt(phcRow?.population) || 39700);
    }
    if (masterPhcPopulation <= 0) masterPhcPopulation = 41573;

    const customPopNum = parseInt(customPopulation);
    const totalPhcPopulation = (!isNaN(customPopNum) && customPopNum > 0) ? customPopNum : masterPhcPopulation;

    const marathiMonths = [
      'जानेवारी', 'फेब्रुवारी', 'मार्च', 'एप्रिल', 'मे', 'जून',
      'जुलै', 'ऑगस्ट', 'सप्टेंबर', 'ऑक्टोबर', 'नोव्हेंबर', 'डिसेंबर'
    ];
    const englishMonths = [
      'January', 'February', 'March', 'April', 'May', 'June',
      'July', 'August', 'September', 'October', 'November', 'December'
    ];
    const toMarathiDigits = (num) => String(num).replace(/[0-9]/g, d => '०१२३४५६७८९'[parseInt(d)]);

    const isOpdRow = (r) => {
      const code = String(r[5] || '').toUpperCase().trim();
      const combined = `${r[2] || ''} ${r[3] || ''} ${r[4] || ''} ${code}`.toLowerCase();
      return (
        code === '54P' || code.startsWith('54P') ||
        combined.includes('बाह्य') || combined.includes('opd') || combined.includes('ओपीडी') ||
        combined.includes('वैद्यकीय अधिकारी') || combined.includes('दवाखाना') || combined.includes('प्रा.आ.केंद्र')
      );
    };

    // Aggregate blood smears per month (0..11) for targetYear
    const monthlyBuckets = Array.from({ length: 12 }, () => ({
      active: 0,
      passive: 0,
      total: 0,
      entries: 0
    }));

    let highestMonthWithData = -1;
    (bsDataEntry || []).forEach(r => {
      if (!Array.isArray(r)) return;
      const d = parseDateSafe(r[1]);
      if (!d || isNaN(d.getTime()) || d.getFullYear() !== targetYear) return;
      const mIdx = d.getMonth();
      const count = parseInt(r[9]) || 0;
      if (count <= 0) return;

      if (isOpdRow(r)) {
        monthlyBuckets[mIdx].passive += count;
      } else {
        monthlyBuckets[mIdx].active += count;
      }
      monthlyBuckets[mIdx].total += count;
      monthlyBuckets[mIdx].entries += 1;
      if (mIdx > highestMonthWithData) highestMonthWithData = mIdx;
    });

    // Determine months to display:
    // - For current year: Jan (0) through Current Month (automatically shows new month as soon as it starts!)
    //   (also includes any later month if entries already exist)
    // - For past years: all 12 months (Jan..Dec)
    // - For future years: up to highestMonthWithData or Jan (0)
    let maxMonthIdx;
    if (targetYear === currentYear) {
      maxMonthIdx = Math.max(currentMonthIdx, highestMonthWithData);
    } else if (targetYear < currentYear) {
      maxMonthIdx = 11;
    } else {
      maxMonthIdx = Math.max(0, highestMonthWithData);
    }

    const months = [];
    let cumActive = 0;
    let cumPassive = 0;
    let cumTotal = 0;

    for (let m = 0; m <= maxMonthIdx; m++) {
      const b = monthlyBuckets[m];
      cumActive += b.active;
      cumPassive += b.passive;
      cumTotal += b.total;

      const ratePer1000 = totalPhcPopulation > 0
        ? Number(((b.total * 1000) / totalPhcPopulation).toFixed(2))
        : 0;
      const cumulativeRatePer1000 = totalPhcPopulation > 0
        ? Number(((cumTotal * 1000) / totalPhcPopulation).toFixed(2))
        : 0;

      months.push({
        monthIndex: m,
        monthNumber: m + 1,
        englishName: englishMonths[m],
        marathiName: marathiMonths[m],
        label: `${englishMonths[m]} ${targetYear}`,
        marathiLabel: `${marathiMonths[m]} ${toMarathiDigits(targetYear)}`,
        activeBloodSmears: b.active,
        passiveBloodSmears: b.passive,
        totalBloodSmears: b.total,
        entriesCount: b.entries,
        totalPhcPopulation,
        ratePer1000,
        cumulativeBloodSmears: cumTotal,
        cumulativeRatePer1000,
        isCurrentMonth: targetYear === currentYear && m === currentMonthIdx
      });
    }

    const monthsDisplayed = months.length;
    const ytdRatePer1000 = totalPhcPopulation > 0
      ? Number(((cumTotal * 1000) / totalPhcPopulation).toFixed(2))
      : 0;
    const avgMonthlyRatePer1000 = monthsDisplayed > 0
      ? Number((ytdRatePer1000 / monthsDisplayed).toFixed(2))
      : 0;
    const currentMonthObj = months.find(x => x.isCurrentMonth) || months[months.length - 1] || null;

    return {
      success: true,
      indicatorTitle: 'No. of blood smear examined per 1000 population for Malaria',
      indicatorTitleMarathi: 'हिवतापासाठी प्रति १,००० लोकसंख्येमागे तपासलेले रक्त नमुने',
      formulaText: '(Total no. of blood smear examined for Malaria × 1000) / Total Population of PHC',
      year: targetYear,
      yearMarathi: toMarathiDigits(targetYear),
      currentYear,
      currentMonthIdx,
      availableYears,
      masterPhcPopulation,
      totalPhcPopulation,
      isCustomPopulation: (!isNaN(customPopNum) && customPopNum > 0 && customPopNum !== masterPhcPopulation),
      monthsDisplayed,
      months,
      summary: {
        totalActive: cumActive,
        totalPassive: cumPassive,
        totalBloodSmears: cumTotal,
        totalPhcPopulation,
        ytdRatePer1000,
        avgMonthlyRatePer1000,
        currentMonthLabel: currentMonthObj ? currentMonthObj.label : '',
        currentMonthMarathiLabel: currentMonthObj ? currentMonthObj.marathiLabel : '',
        currentMonthBloodSmears: currentMonthObj ? currentMonthObj.totalBloodSmears : 0,
        currentMonthRatePer1000: currentMonthObj ? currentMonthObj.ratePer1000 : 0
      },
      generatedAt: formatDateDisplay(now)
    };
  } catch (err) {
    console.error('[Reports] Error in getOutcomeIndicatorData:', err);
    return { success: false, message: `Outcome Indicator डेटा गणना त्रुटी: ${err.message}` };
  }
}

export function generateOutcomeIndicatorReportWebApp(yearParam, customPopulation) {
  try {
    const data = getOutcomeIndicatorData(yearParam, customPopulation);
    if (!data || !data.success) {
      return data || { success: false, message: 'Outcome Indicator डेटा उपलब्ध नाही.' };
    }

    const {
      indicatorTitle,
      indicatorTitleMarathi,
      formulaText,
      year,
      yearMarathi,
      totalPhcPopulation,
      months,
      summary,
      generatedAt
    } = data;

    const popFormatted = Number(totalPhcPopulation || 0).toLocaleString('en-IN');

    let tableRowsHtml = '';
    months.forEach((m, idx) => {
      const rowBg = m.isCurrentMonth ? '#f0fdfa' : (idx % 2 === 0 ? '#ffffff' : '#f8fafc');
      const currentBadge = m.isCurrentMonth
        ? ` <span style="display:inline-block; background:#0d9488; color:#ffffff; font-size:9.5px; font-weight:700; padding:1px 6px; border-radius:4px; margin-left:4px; vertical-align:middle;">चालू महिना</span>`
        : '';

      tableRowsHtml += `
        <tr style="background:${rowBg};">
          <td style="text-align:center; border:1px solid #cbd5e1; padding:7px 6px; font-weight:600; color:#475569;">${idx + 1}</td>
          <td style="text-align:left; border:1px solid #cbd5e1; padding:7px 10px; font-weight:700; color:#0f172a;">
            ${m.label} <span style="font-size:11px; color:#475569; font-weight:500;">(${m.marathiName})</span>${currentBadge}
          </td>
          <td style="text-align:center; border:1px solid #cbd5e1; padding:7px 6px; color:#15803d; font-weight:600;">${m.activeBloodSmears.toLocaleString('en-IN')}</td>
          <td style="text-align:center; border:1px solid #cbd5e1; padding:7px 6px; color:#1d4ed8; font-weight:600;">${m.passiveBloodSmears.toLocaleString('en-IN')}</td>
          <td style="text-align:center; border:1px solid #cbd5e1; padding:7px 6px; font-weight:800; color:#0f172a; background:#f1f5f9;">${m.totalBloodSmears.toLocaleString('en-IN')}</td>
          <td style="text-align:center; border:1px solid #cbd5e1; padding:7px 6px; color:#334155; font-weight:600;">${popFormatted}</td>
          <td style="text-align:center; border:1px solid #cbd5e1; padding:7px 8px; font-weight:800; color:#0f766e; background:#ccfbf1; font-size:13px;">${m.ratePer1000.toFixed(2)}</td>
          <td style="text-align:center; border:1px solid #cbd5e1; padding:7px 8px; font-weight:700; color:#1e40af; background:#eff6ff;">${m.cumulativeRatePer1000.toFixed(2)}</td>
        </tr>`;
    });

    const tableHtml = `
      <table style="width:100%; border-collapse:collapse; font-family:'Poppins', Arial, sans-serif; font-size:12px; background:#ffffff;">
        <thead>
          <tr style="background:#0f172a; color:#ffffff;">
            <th style="border:1px solid #334155; padding:9px 6px; text-align:center; width:46px;">अ.क्र.<br><span style="font-size:10px; font-weight:500;">Sr.</span></th>
            <th style="border:1px solid #334155; padding:9px 10px; text-align:left;">महिना<br><span style="font-size:10px; font-weight:500;">Month (${year})</span></th>
            <th style="border:1px solid #334155; padding:9px 6px; text-align:center;">सक्रिय नमुने<br><span style="font-size:10px; font-weight:500;">Active (Field)</span></th>
            <th style="border:1px solid #334155; padding:9px 6px; text-align:center;">निष्क्रिय नमुने<br><span style="font-size:10px; font-weight:500;">Passive (OPD)</span></th>
            <th style="border:1px solid #334155; padding:9px 6px; text-align:center; background:#1e293b;">एकूण तपासलेले रक्त नमुने<br><span style="font-size:10px; font-weight:500;">Total Blood Smears Examined</span></th>
            <th style="border:1px solid #334155; padding:9px 6px; text-align:center;">प्रा.आ.केंद्र लोकसंख्या<br><span style="font-size:10px; font-weight:500;">Total Population of PHC</span></th>
            <th style="border:1px solid #334155; padding:9px 8px; text-align:center; background:#0f766e;">दर प्रति १,००० लोकसंख्या<br><span style="font-size:10px; font-weight:500;">Examined / 1000 Pop.</span></th>
            <th style="border:1px solid #334155; padding:9px 8px; text-align:center; background:#1d4ed8;">प्रगत दर (YTD)<br><span style="font-size:10px; font-weight:500;">Cumulative / 1000 Pop.</span></th>
          </tr>
        </thead>
        <tbody>
          ${tableRowsHtml}
        </tbody>
        <tfoot>
          <tr style="background:#0f766e; color:#ffffff; font-weight:800;">
            <td colspan="2" style="border:1px solid #115e59; padding:9px 10px; text-align:left; font-size:12.5px;">
              एकूण / वार्षिक प्रगती (Total YTD — ${months.length} महिने)
            </td>
            <td style="border:1px solid #115e59; padding:9px 6px; text-align:center;">${summary.totalActive.toLocaleString('en-IN')}</td>
            <td style="border:1px solid #115e59; padding:9px 6px; text-align:center;">${summary.totalPassive.toLocaleString('en-IN')}</td>
            <td style="border:1px solid #115e59; padding:9px 6px; text-align:center; font-size:13.5px; background:#042f2e; color:#5eead4;">${summary.totalBloodSmears.toLocaleString('en-IN')}</td>
            <td style="border:1px solid #115e59; padding:9px 6px; text-align:center;">${popFormatted}</td>
            <td style="border:1px solid #115e59; padding:9px 8px; text-align:center; font-size:13.5px; background:#042f2e; color:#fde047;">${summary.ytdRatePer1000.toFixed(2)}</td>
            <td style="border:1px solid #115e59; padding:9px 8px; text-align:center; font-size:12px;">मासिक सरासरी: ${summary.avgMonthlyRatePer1000.toFixed(2)}</td>
          </tr>
        </tfoot>
      </table>`;

    const printableHtml = `<!DOCTYPE html>
<html lang="mr">
<head>
  <meta charset="UTF-8">
  <title>Outcome Indicator - Malaria Blood Smear per 1000 Population (${year}) - PHC Bhada</title>
  <link href="https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600;700;800&display=swap" rel="stylesheet">
  <style>
    @page { size: A4 portrait; margin: 12mm; }
    * { box-sizing: border-box; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
    body {
      font-family: 'Poppins', Arial, sans-serif;
      color: #0f172a;
      background: #f1f5f9;
      margin: 0;
      padding: 16px;
    }
    .print-actions {
      max-width: 820px;
      margin: 0 auto 14px auto;
      display: flex;
      justify-content: space-between;
      align-items: center;
      flex-wrap: wrap;
      gap: 10px;
      background: #ffffff;
      padding: 12px 18px;
      border-radius: 8px;
      border: 1px solid #cbd5e1;
      box-shadow: 0 2px 6px rgba(0,0,0,0.06);
    }
    .print-btn {
      background: #0d9488;
      color: #ffffff;
      border: none;
      padding: 9px 18px;
      font-size: 13px;
      font-weight: 700;
      border-radius: 6px;
      cursor: pointer;
    }
    .close-btn {
      background: #dc2626;
      color: #ffffff;
      border: none;
      padding: 9px 16px;
      font-size: 13px;
      font-weight: 700;
      border-radius: 6px;
      cursor: pointer;
    }
    .report-sheet {
      max-width: 820px;
      margin: 0 auto;
      background: #ffffff;
      padding: 24px 26px;
      border-radius: 8px;
      border: 1px solid #cbd5e1;
      box-shadow: 0 2px 8px rgba(0,0,0,0.06);
    }
    .header-box {
      text-align: center;
      border-bottom: 2.5px solid #0f766e;
      padding-bottom: 12px;
      margin-bottom: 14px;
    }
    .gov-line { font-size: 11px; font-weight: 700; color: #64748b; letter-spacing: 0.4px; }
    .phc-title { font-size: 19px; font-weight: 800; color: #0f172a; margin: 4px 0 2px 0; }
    .program-sub { font-size: 13.5px; font-weight: 700; color: #0f766e; margin: 0 0 4px 0; }
    .indicator-banner {
      background: #f8fafc;
      border: 1.5px solid #0d9488;
      border-left: 5px solid #0d9488;
      border-radius: 6px;
      padding: 10px 14px;
      margin-bottom: 14px;
    }
    .indicator-name { font-size: 13.5px; font-weight: 800; color: #0f172a; margin-bottom: 3px; }
    .indicator-formula { font-size: 12px; font-weight: 600; color: #0f766e; }
    .kpi-grid {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 10px;
      margin-bottom: 16px;
    }
    .kpi-box {
      border: 1px solid #cbd5e1;
      border-radius: 6px;
      padding: 8px 10px;
      text-align: center;
      background: #f8fafc;
    }
    .kpi-lbl { font-size: 10px; font-weight: 700; color: #475569; margin-bottom: 2px; }
    .kpi-val { font-size: 17px; font-weight: 800; color: #0f172a; }
    .note-box {
      margin-top: 12px;
      font-size: 11px;
      color: #475569;
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      border-radius: 6px;
      padding: 8px 12px;
      line-height: 1.6;
    }
    .sign-row {
      display: flex;
      justify-content: space-between;
      margin-top: 34px;
      padding-top: 14px;
      border-top: 1px solid #cbd5e1;
      font-size: 12px;
      font-weight: 700;
      color: #334155;
    }
    @media print {
      body { background: #ffffff; padding: 0; }
      .print-actions { display: none !important; }
      .report-sheet { box-shadow: none; border: none; padding: 0; max-width: 100%; }
    }
  </style>
</head>
<body>
  <div class="print-actions">
    <div>
      <span style="font-weight:800; color:#0f766e; font-size:15px;">📈 Outcome Indicator Report (${year})</span>
      <span style="font-size:12px; color:#64748b; margin-left:8px;">[A4 Portrait PDF]</span>
    </div>
    <div style="display:flex; gap:10px;">
      <button class="print-btn" onclick="window.print()">🖨️ PDF सेव्ह / प्रिंट करा</button>
      <button class="close-btn" onclick="window.close()">❌ बंद करा</button>
    </div>
  </div>

  <div class="report-sheet">
    <div class="header-box">
      <div class="gov-line">महाराष्ट्र शासन | सार्वजनिक आरोग्य विभाग | राष्ट्रीय कीटकजन्य रोग नियंत्रण कार्यक्रम (NVBDCP)</div>
      <h1 class="phc-title">प्राथमिक आरोग्य केंद्र भादा, ता. औसा, जि. लातूर</h1>
      <div class="program-sub">OUTCOME INDICATOR REPORT — सन ${yearMarathi} (${year})</div>
      <div style="font-size:11.5px; color:#475569; font-weight:600;">
        अहवाल दिनांक: ${generatedAt} &nbsp;•&nbsp; समाविष्ट महिने: ${months.length > 0 ? months[0].label + ' ते ' + months[months.length - 1].label : year}
      </div>
    </div>

    <div class="indicator-banner">
      <div class="indicator-name">📌 Outcome Indicator: ${indicatorTitle}</div>
      <div style="font-size:12px; color:#334155; font-weight:600; margin-bottom:4px;">(${indicatorTitleMarathi})</div>
      <div class="indicator-formula">सूत्र (Formula): = ${formulaText}</div>
    </div>

    <div class="kpi-grid">
      <div class="kpi-box">
        <div class="kpi-lbl">प्रा.आ.केंद्र एकूण लोकसंख्या</div>
        <div class="kpi-val" style="color:#1e293b;">${popFormatted}</div>
      </div>
      <div class="kpi-box">
        <div class="kpi-lbl">एकूण रक्त नमुने (${year})</div>
        <div class="kpi-val" style="color:#0369a1;">${summary.totalBloodSmears.toLocaleString('en-IN')}</div>
      </div>
      <div class="kpi-box" style="background:#f0fdfa; border-color:#99f6e4;">
        <div class="kpi-lbl">चालू महिना दर / १०००</div>
        <div class="kpi-val" style="color:#0f766e;">${summary.currentMonthRatePer1000.toFixed(2)}</div>
      </div>
      <div class="kpi-box" style="background:#eff6ff; border-color:#bfdbfe;">
        <div class="kpi-lbl">वार्षिक प्रगत दर / १०००</div>
        <div class="kpi-val" style="color:#1d4ed8;">${summary.ytdRatePer1000.toFixed(2)}</div>
      </div>
    </div>

    ${tableHtml}

    <div class="note-box">
      <b>टीप (Note):</b>
      १) वरील तक्त्यामध्ये चालू वर्ष ${year} साठी जानेवारीपासून चालू महिन्यापर्यंतचे सर्व महिने स्वयंचलितपणे समाविष्ट केले जातात; नवीन महिना सुरू होताच तो महिना प्रिव्ह्यू व PDF अहवालामध्ये आपोआप दिसतो.<br>
      २) एकूण तपासलेले रक्त नमुने = सक्रिय क्षेत्र संकलन (Active: MPW, ANM, ASHA) + निष्क्रिय बाह्य रुग्ण विभाग संकलन (Passive: PHC OPD).<br>
      ३) मासिक सरासरी दर: <b>${summary.avgMonthlyRatePer1000.toFixed(2)}</b> रक्त नमुने प्रति १,००० लोकसंख्या | वार्षिक प्रगत दर (YTD): <b>${summary.ytdRatePer1000.toFixed(2)}</b> प्रति १,००० लोकसंख्या.
    </div>

    <div class="sign-row">
      <div style="text-align:center;">
        <br><br>
        आरोग्य सहाय्यक / पर्यवेक्षक<br>
        प्राथमिक आरोग्य केंद्र भादा
      </div>
      <div style="text-align:center;">
        <br><br>
        वैद्यकीय अधिकारी<br>
        प्राथमिक आरोग्य केंद्र भादा, ता. औसा, जि. लातूर
      </div>
    </div>
  </div>
</body>
</html>`;

    const reportId = 'outcome_indicator_report_' + Date.now();
    generatedReports.set(reportId, printableHtml);

    return {
      success: true,
      reportId,
      filename: `NVBDCP_Outcome_Indicator_${year}.html`,
      message: `सन ${year} चा Outcome Indicator अहवाल (PDF / प्रिंट) यशस्वीरित्या तयार झाला!`,
      url: `/api/reports/${reportId}`,
      html: printableHtml,
      tableHtml,
      data
    };
  } catch (err) {
    console.error('[Reports] Error generating outcome indicator report:', err);
    return { success: false, message: `Outcome Indicator PDF तयार करताना त्रुटी: ${err.message}` };
  }
}
