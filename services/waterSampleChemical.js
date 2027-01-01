/**
 * DPHL Latur / BIS Specification 10500:2012 — Chemical Examination Report Engine
 * Pure domain module for evaluating all 12 official drinking-water chemical parameters,
 * determining Remark Category A / B / C, and rendering a printable 2-page A4 report
 * matching the District Public Health Laboratory (Latur) official format.
 */

export const BIS_CHEMICAL_PARAMETERS = Object.freeze([
  Object.freeze({ key: 'physicalAppearance', srNo: 1, label: 'Physical Appearance', unit: '', desirableLabel: '—', permissibleLabel: '—', type: 'text', defaultOptions: ['Clear', 'Slightly Turbid', 'Turbid', 'Coloured'] }),
  Object.freeze({ key: 'odour', srNo: 2, label: 'Odour', unit: '', desirableLabel: 'Agreeable', permissibleLabel: 'Agreeable', type: 'text', defaultOptions: ['Agreeable', 'Unagreeable'] }),
  Object.freeze({ key: 'turbidity', srNo: 3, label: 'Turbidity (as N.T.U.)', unit: 'NTU', desirableLabel: '1.0', permissibleLabel: '5.0', type: 'number', step: '0.01', min: 0, desirableMax: 1.0, permissibleMax: 5.0 }),
  Object.freeze({ key: 'ph', srNo: 4, label: 'pH Value', unit: '', desirableLabel: '6.5 to 8.5', permissibleLabel: 'No relaxation', type: 'number', step: '0.01', min: 0, max: 14, desirableMin: 6.5, desirableMax: 8.5, noRelaxation: true }),
  Object.freeze({ key: 'chlorides', srNo: 5, label: 'Chlorides (as Cl)', unit: 'mg/L', desirableLabel: '250', permissibleLabel: '1000', type: 'number', step: '0.01', min: 0, desirableMax: 250, permissibleMax: 1000 }),
  Object.freeze({ key: 'nitrates', srNo: 6, label: 'Nitrates (as NO3)', unit: 'mg/L', desirableLabel: '45', permissibleLabel: 'No relaxation', type: 'number', step: '0.01', min: 0, desirableMax: 45, noRelaxation: true }),
  Object.freeze({ key: 'totalHardness', srNo: 7, label: 'Total Hardness (as CaCO3)', unit: 'mg/L', desirableLabel: '200', permissibleLabel: '600', type: 'number', step: '0.01', min: 0, desirableMax: 200, permissibleMax: 600 }),
  Object.freeze({ key: 'alkalinity', srNo: 8, label: 'Alkalinity (as CaCO3)', unit: 'mg/L', desirableLabel: '200', permissibleLabel: '600', type: 'number', step: '0.01', min: 0, desirableMax: 200, permissibleMax: 600 }),
  Object.freeze({ key: 'tds', srNo: 9, label: 'Total Dissolved Solids', unit: 'mg/L', desirableLabel: '500', permissibleLabel: '2000', type: 'number', step: '0.1', min: 0, desirableMax: 500, permissibleMax: 2000 }),
  Object.freeze({ key: 'iron', srNo: 10, label: 'Iron (as Fe)', unit: 'mg/L', desirableLabel: '0.3', permissibleLabel: 'No relaxation', type: 'number', step: '0.001', min: 0, desirableMax: 0.3, noRelaxation: true }),
  Object.freeze({ key: 'fluoride', srNo: 11, label: 'Fluoride (as F)', unit: 'mg/L', desirableLabel: '1.0', permissibleLabel: '1.5', type: 'number', step: '0.001', min: 0, desirableMax: 1.0, permissibleMax: 1.5 }),
  Object.freeze({ key: 'otherTests', srNo: 12, label: 'Other Tests (if any)', unit: '', desirableLabel: '—', permissibleLabel: '—', type: 'text' })
]);

// Short friendly names used in auto-generated remarks sentence
const REMARK_SHORT_NAMES = Object.freeze({
  odour: 'Odour',
  turbidity: 'Turbidity',
  ph: 'pH Value',
  chlorides: 'Chlorides',
  nitrates: 'Nitrates',
  totalHardness: 'Total Hardness',
  alkalinity: 'Alkalinity',
  tds: 'TDS',
  iron: 'Iron',
  fluoride: 'Fluoride'
});

function escapeHtml(value) {
  return String(value == null ? '' : value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function joinNaturalList(items) {
  const arr = (items || []).filter(Boolean);
  if (arr.length === 0) return '';
  if (arr.length === 1) return arr[0];
  if (arr.length === 2) return `${arr[0]} and ${arr[1]}`;
  return `${arr.slice(0, -1).join(', ')} and ${arr[arr.length - 1]}`;
}

export function formatShortDate(iso) {
  const s = String(iso || '').trim();
  const m = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return s || '—';
  return `${m[3]}/${m[2]}/${m[1]}`;
}

/**
 * Evaluates a single BIS 10500:2012 parameter value.
 * Returns: 'within_desirable' | 'above_desirable' | 'exceeds_permissible' | 'not_provided'
 */
export function evaluateChemicalParameter(paramKey, rawValue) {
  const param = BIS_CHEMICAL_PARAMETERS.find((p) => p.key === paramKey);
  if (!param) return { status: 'not_provided', numericValue: null, label: '—' };

  const cleaned = String(rawValue == null ? '' : rawValue).trim();
  if (!cleaned || cleaned === '—' || cleaned === '-') {
    return { status: 'not_provided', numericValue: null, label: 'Not entered' };
  }

  if (paramKey === 'odour') {
    const low = cleaned.toLowerCase();
    if (low === 'agreeable' || low === 'normal' || low === 'none') {
      return { status: 'within_desirable', numericValue: null, label: 'Agreeable' };
    }
    return { status: 'exceeds_permissible', numericValue: null, label: 'Unagreeable' };
  }

  if (param.type !== 'number') {
    return { status: 'within_desirable', numericValue: null, label: cleaned };
  }

  const num = Number(cleaned);
  if (!Number.isFinite(num) || num < 0) {
    return { status: 'not_provided', numericValue: null, label: 'Invalid' };
  }

  // Range parameter (pH 6.5 to 8.5, no relaxation)
  if (typeof param.desirableMin === 'number') {
    if (num < param.desirableMin || num > param.desirableMax) {
      return { status: 'exceeds_permissible', numericValue: num, label: 'Outside BIS Limit' };
    }
    return { status: 'within_desirable', numericValue: num, label: 'Within Desirable' };
  }

  // Upper-bound parameters
  if (param.noRelaxation) {
    if (num > param.desirableMax) {
      return { status: 'exceeds_permissible', numericValue: num, label: 'Exceeds BIS Limit (No relaxation)' };
    }
    return { status: 'within_desirable', numericValue: num, label: 'Within Desirable' };
  }

  if (num > param.permissibleMax) {
    return { status: 'exceeds_permissible', numericValue: num, label: 'Exceeds Permissible' };
  }
  if (num > param.desirableMax) {
    return { status: 'above_desirable', numericValue: num, label: 'Above Desirable' };
  }
  return { status: 'within_desirable', numericValue: num, label: 'Within Desirable' };
}

/**
 * Evaluates a full Chemical Examination sheet against BIS 10500:2012 limits
 * and derives Remark Category A (Potable), B (Above Desirable), or C (Non-Potable).
 */
export function evaluateChemicalReport(values = {}) {
  const evaluations = {};
  const aboveDesirable = [];
  const exceedingPermissible = [];
  let enteredCount = 0;

  for (const param of BIS_CHEMICAL_PARAMETERS) {
    const raw = values[param.key];
    const res = evaluateChemicalParameter(param.key, raw);
    evaluations[param.key] = res;
    if (res.status !== 'not_provided') enteredCount++;
    if (res.status === 'above_desirable' && REMARK_SHORT_NAMES[param.key]) {
      aboveDesirable.push(REMARK_SHORT_NAMES[param.key]);
    } else if (res.status === 'exceeds_permissible' && REMARK_SHORT_NAMES[param.key]) {
      exceedingPermissible.push(REMARK_SHORT_NAMES[param.key]);
    }
  }

  let remarkCategory = 'A';
  let chemicalResult = 'Potable';
  let autoRemarks = 'Sample is potable / chemically fit for drinking purpose on the basis of analysed parameters only.';

  if (exceedingPermissible.length > 0) {
    remarkCategory = 'C';
    chemicalResult = 'Non-Potable';
    const parts = [`${joinNaturalList(exceedingPermissible)} exceed${exceedingPermissible.length === 1 ? 's' : ''} permissible limit`];
    if (aboveDesirable.length > 0) {
      parts.push(`${joinNaturalList(aboveDesirable)} more than desirable limit`);
    }
    autoRemarks = `Contains ${parts.join('; ')}. Hence, this water source is chemically non-potable / unfit for drinking purpose on the basis of analysed parameters only.`;
  } else if (aboveDesirable.length > 0) {
    remarkCategory = 'B';
    chemicalResult = 'Potable (Above Desirable)';
    autoRemarks = `${joinNaturalList(aboveDesirable)} ${aboveDesirable.length === 1 ? 'is' : 'are'} more than desirable limit.`;
  } else if (enteredCount === 0) {
    remarkCategory = 'A';
    chemicalResult = 'Pending';
    autoRemarks = 'Enter analytical results to evaluate BIS 10500:2012 compliance.';
  }

  return {
    evaluations,
    enteredCount,
    parametersAboveDesirable: aboveDesirable,
    parametersExceedingPermissible: exceedingPermissible,
    remarkCategory,
    chemicalResult,
    autoRemarks
  };
}

/**
 * Sanitizes incoming chemical report payload strictly before database persistence.
 */
export function normalizeChemicalReportInput(raw = {}) {
  const cleanStr = (v, max = 200) => String(v == null ? '' : v).replace(/\r\n/g, '\n').trim().slice(0, max);
  const parseNumOrNull = (v) => {
    const s = cleanStr(v, 40);
    if (!s || s === '—' || s === '-') return null;
    const n = Number(s);
    return Number.isFinite(n) && n >= 0 ? n : null;
  };

  const values = {
    physicalAppearance: cleanStr(raw.physicalAppearance, 80),
    odour: cleanStr(raw.odour, 80),
    turbidity: parseNumOrNull(raw.turbidity),
    ph: parseNumOrNull(raw.ph),
    chlorides: parseNumOrNull(raw.chlorides),
    nitrates: parseNumOrNull(raw.nitrates),
    totalHardness: parseNumOrNull(raw.totalHardness),
    alkalinity: parseNumOrNull(raw.alkalinity),
    tds: parseNumOrNull(raw.tds),
    iron: parseNumOrNull(raw.iron),
    fluoride: parseNumOrNull(raw.fluoride),
    otherTests: cleanStr(raw.otherTests, 200)
  };

  const evaluation = evaluateChemicalReport(values);
  const overrideCategory = ['A', 'B', 'C'].includes(String(raw.remarkCategory || '').toUpperCase())
    ? String(raw.remarkCategory).toUpperCase()
    : evaluation.remarkCategory;

  const chemicalResult = overrideCategory === 'C'
    ? 'Non-Potable'
    : overrideCategory === 'B'
      ? 'Potable (Above Desirable)'
      : (evaluation.enteredCount > 0 ? 'Potable' : 'Pending');

  return {
    labName: cleanStr(raw.labName, 160) || 'District Public Health Laboratory, Latur',
    labPhone: cleanStr(raw.labPhone, 40) || '220905',
    labEmail: cleanStr(raw.labEmail, 120),
    labRefNo: cleanStr(raw.labRefNo, 100),
    reportDate: cleanStr(raw.reportDate, 20),
    dateOfReceipt: cleanStr(raw.dateOfReceipt, 20),
    dateOfExamination: cleanStr(raw.dateOfExamination, 60),
    forwardedTo: cleanStr(raw.forwardedTo, 200) || 'वैद्यकीय अधिकारी, प्राथमिक आरोग्य केंद्र भादा, ता. औसा, जि. लातूर',
    letterRefNo: cleanStr(raw.letterRefNo, 100),
    letterDate: cleanStr(raw.letterDate, 20),
    feeRs: cleanStr(raw.feeRs, 40),
    receiptNoDate: cleanStr(raw.receiptNoDate, 100),
    signatoryTitle: cleanStr(raw.signatoryTitle, 160) || 'Chief Bacteriologist, District Public Health Laboratory, LATUR-413531',
    sampleLabel: cleanStr(raw.sampleLabel, 180),
    values,
    evaluation,
    remarkCategory: overrideCategory,
    chemicalResult,
    remarksText: cleanStr(raw.remarksText, 1200) || evaluation.autoRemarks
  };
}

/**
 * Generates printable 2-page A4 HTML mirroring the District Public Health Laboratory, Latur
 * "REPORT ON CHEMICAL EXAMINATION OF WATER FOR DRINKING PURPOSES" (BIS 10500:2012).
 */
export function buildChemicalReportHtml(sample = {}, examination = {}, report = {}) {
  const norm = normalizeChemicalReportInput(report);
  const ev = norm.evaluation;
  const displayVal = (key) => {
    const v = norm.values[key];
    return v === null || v === undefined || v === '' ? '—' : escapeHtml(v);
  };
  const cellCls = (key) => {
    const st = ev.evaluations[key]?.status;
    if (st === 'exceeds_permissible') return 'val-red';
    if (st === 'above_desirable') return 'val-amber';
    if (st === 'within_desirable') return 'val-ok';
    return '';
  };

  const sampleHeader = escapeHtml(
    norm.sampleLabel ||
    `${sample.village || ''} — ${sample.water_source_name || ''}`.trim() ||
    examination.examination_id ||
    '(1)'
  );

  const tickA = norm.remarkCategory === 'A' ? '✓' : '✗';
  const tickB = norm.remarkCategory === 'B' ? '✓' : '✗';
  const tickC = norm.remarkCategory === 'C' ? '✓' : '✗';

  const rowsHtml = BIS_CHEMICAL_PARAMETERS.map((p) => `
    <tr>
      <td class="num">${p.srNo}.</td>
      <td>${escapeHtml(p.label)}</td>
      <td class="val ${cellCls(p.key)}">${displayVal(p.key)}</td>
      <td class="center">${escapeHtml(p.desirableLabel)}</td>
      <td class="center">${escapeHtml(p.permissibleLabel)}</td>
    </tr>
  `).join('');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>Chemical Examination Report — ${escapeHtml(examination.examination_id || sample.sample_id || '')}</title>
  <style>
    @page { size: A4 portrait; margin: 12mm; }
    * { box-sizing: border-box; }
    body { font-family: 'Noto Sans Devanagari', 'Segoe UI', Arial, sans-serif; color: #0f172a; margin: 0; padding: 0; background: #fff; font-size: 11.5px; line-height: 1.45; }
    .page { width: 100%; max-width: 186mm; margin: 0 auto; padding: 6px 4px; page-break-after: always; }
    .page:last-child { page-break-after: auto; }
    .form-code { text-align: right; font-size: 9px; color: #475569; margin-bottom: 4px; }
    .lab-head { text-align: center; border-bottom: 2px solid #0f172a; padding-bottom: 6px; margin-bottom: 8px; }
    .lab-head h1 { font-size: 15px; margin: 0; }
    .lab-sub { display: flex; justify-content: space-between; font-size: 10.5px; margin: 4px 0; }
    .report-title { text-align: center; font-size: 13px; font-weight: 800; letter-spacing: 0.2px; margin: 8px 0 6px; text-transform: uppercase; }
    .id-bar { display: flex; justify-content: space-between; background: #fffbeb; border: 1px solid #fcd34d; padding: 5px 10px; font-size: 10.5px; margin-bottom: 6px; font-family: ui-monospace, Menlo, Consolas, monospace; font-weight: 700; }
    .dates-row { display: flex; justify-content: space-between; font-size: 10.5px; margin: 6px 0; border-bottom: 1px solid #cbd5e1; padding-bottom: 5px; }
    .unit-note { text-align: center; font-size: 10px; font-style: italic; color: #334155; margin: 4px 0 8px; }
    table { width: 100%; border-collapse: collapse; margin: 6px 0 10px; font-size: 11px; }
    th, td { border: 1px solid #1e293b; padding: 6px 8px; vertical-align: middle; }
    th { background: #f8fafc; font-weight: 700; }
    .num { text-align: center; width: 38px; }
    .center { text-align: center; }
    .val { text-align: center; font-weight: 700; min-width: 110px; }
    .val-ok { color: #065f46; }
    .val-amber { color: #92400e; background: #fffbeb; }
    .val-red { color: #991b1b; background: #fef2f2; }
    .disclaimer { font-size: 10px; color: #334155; margin-top: 12px; display: flex; justify-content: space-between; align-items: flex-end; }
    .remarks-title { text-align: center; font-size: 14px; font-weight: 800; margin: 12px 0 14px; border-bottom: 1.5px solid #0f172a; padding-bottom: 6px; }
    .rem-block { border: 1px solid #cbd5e1; padding: 10px 12px; margin-bottom: 12px; border-radius: 3px; }
    .rem-block.selected { border: 1.5px solid #0f172a; background: #f8fafc; }
    .rem-mark { font-weight: 800; font-size: 13px; margin-right: 6px; }
    .rem-detail { border-bottom: 1px dashed #64748b; padding: 6px 4px; margin: 6px 0; min-height: 24px; font-weight: 600; }
    .meta-grid { display: grid; grid-template-columns: 1.3fr 1fr; gap: 14px; margin-top: 18px; border-top: 1.5px solid #0f172a; padding-top: 12px; font-size: 11px; }
    .sig-box { margin-top: 34px; text-align: right; font-weight: 700; font-size: 11px; }
    .legend { font-size: 9.5px; color: #475569; margin-top: 6px; }
  </style>
</head>
<body>
  <!-- PAGE 1: ANALYTICAL RESULTS -->
  <div class="page">
    <div class="form-code">G.Pz.Pune-P/31-(500 Pads)-4-2015 • BIS 10500 : 2012</div>
    <div class="lab-head">
      <h1>${escapeHtml(norm.labName)}</h1>
      <div class="lab-sub">
        <span>E-mail-ID: ${escapeHtml(norm.labEmail || '—')}</span>
        <span>Phone No.: ${escapeHtml(norm.labPhone || '—')}</span>
      </div>
    </div>

    <div class="report-title">Report on Chemical Examination of Water for Drinking Purposes</div>

    <div class="id-bar">
      <span>Common Sample ID: ${escapeHtml(sample.sample_id || '—')}</span>
      <span>Chemical Exam ID: ${escapeHtml(examination.examination_id || '—')}</span>
    </div>

    <div class="dates-row">
      <span><strong>Date of Collection:</strong> ${escapeHtml(formatShortDate(sample.collection_date))}</span>
      <span><strong>Date of Receipt:</strong> ${escapeHtml(formatShortDate(norm.dateOfReceipt))}</span>
      <span><strong>Date of Examination:</strong> ${escapeHtml(norm.dateOfExamination || '—')}</span>
    </div>

    <div class="unit-note">(All the Analytical Results are in mg./Litre except pH, Turbidity)</div>

    <table>
      <thead>
        <tr>
          <th rowspan="2" class="num">Sr.<br>No.</th>
          <th rowspan="2">TEST PARAMETER</th>
          <th rowspan="2" class="center">Sample (1)<br><span style="font-weight:500;font-size:10px;">${sampleHeader}</span></th>
          <th colspan="2" class="center">BIS Specification 10500 : 2012<br>Normal Values</th>
        </tr>
        <tr>
          <th class="center">Desirable<br>Limits</th>
          <th class="center">Permissible<br>Limits</th>
        </tr>
      </thead>
      <tbody>
        ${rowsHtml}
      </tbody>
    </table>

    <div class="legend">
      Color key: <strong style="color:#065f46;">Green</strong> = Within desirable &nbsp;|&nbsp;
      <strong style="color:#92400e;">Amber</strong> = Above desirable (within permissible) &nbsp;|&nbsp;
      <strong style="color:#991b1b;">Red</strong> = Exceeds permissible / No relaxation limit
    </div>

    <div class="disclaimer">
      <div>
        • This report is restricted only for the sample/s submitted to this Laboratory.<br>
        • This Sample/s is / are not Collected by this Laboratory.
      </div>
      <strong>(P.T.O.)</strong>
    </div>
  </div>

  <!-- PAGE 2: REMARKS -->
  <div class="page">
    <div class="remarks-title">(2)<br>REMARKS</div>

    <div class="rem-block ${norm.remarkCategory === 'A' ? 'selected' : ''}">
      <span class="rem-mark">${tickA}</span><strong>A)</strong> Sample No. (s) <strong>${norm.remarkCategory === 'A' ? '1' : '—'}</strong> is/are potable / chemically fit for drinking purpose on the basis of analysed parameters only.
      <div style="font-size:10.5px;margin-top:4px;color:#334155;">
        However, this / these water source/s can be used for drinking purpose only after proper treatment, disinfection and ascertaining its bacteriological quality frequently or regularly.
      </div>
    </div>

    <div class="rem-block ${norm.remarkCategory === 'B' ? 'selected' : ''}">
      <span class="rem-mark">${tickB}</span><strong>B)</strong> Sample No. (s) <strong>${norm.remarkCategory === 'B' ? '1' : '—'}</strong> Contains:
      <div class="rem-detail">${norm.remarkCategory === 'B' ? escapeHtml(norm.remarksText) : '—'}</div>
      <div style="font-size:10.5px;margin-top:4px;color:#334155;">
        However, if there is no any other alternate source available nearby then this/these water source/s can be used for drinking purpose only after proper treatment, disinfection and ascertaining its bacteriological quality frequently or regularly.
      </div>
    </div>

    <div class="rem-block ${norm.remarkCategory === 'C' ? 'selected' : ''}">
      <span class="rem-mark">${tickC}</span><strong>C)</strong> Sample No. (s) <strong>${norm.remarkCategory === 'C' ? '1' : '—'}</strong> Contains:
      <div class="rem-detail">${norm.remarkCategory === 'C' ? escapeHtml(norm.remarksText) : '—'}</div>
      <div style="font-size:10.5px;margin-top:4px;color:#334155;">
        Hence, this / these water source/s is / are chemically non-potable / unfit for drinking purpose on the basis of analysed parameters only.
      </div>
    </div>

    <div class="meta-grid">
      <div>
        <div><strong>HEALTH SERVICES</strong></div>
        <div style="margin-top:8px;"><strong>Forwarded With Compliments To:</strong></div>
        <div style="margin-top:4px;font-weight:600;">${escapeHtml(norm.forwardedTo)}</div>
        <div style="margin-top:12px;">With reference to letter No.: <strong>${escapeHtml(norm.letterRefNo || '—')}</strong> &nbsp; Dated: <strong>${escapeHtml(formatShortDate(norm.letterDate))}</strong></div>
        <div style="margin-top:6px;">Fee Rs.: <strong>${escapeHtml(norm.feeRs || '—')}</strong></div>
        <div style="margin-top:6px;">Receipt No. and Date: <strong>${escapeHtml(norm.receiptNoDate || '—')}</strong></div>
      </div>
      <div style="text-align:right;">
        <div><strong>No.:</strong> ${escapeHtml(norm.labRefNo || '—')}</div>
        <div style="margin-top:6px;"><strong>Date:</strong> ${escapeHtml(formatShortDate(norm.reportDate))}</div>
        <div style="margin-top:10px;font-family:ui-monospace,Menlo,Consolas,monospace;font-size:10px;color:#334155;">
          Result: <strong>${escapeHtml(norm.chemicalResult)}</strong>
        </div>
        <div class="sig-box">
          <div style="margin-bottom:26px;">__________________________</div>
          <div>${escapeHtml(norm.signatoryTitle)}</div>
        </div>
      </div>
    </div>
  </div>
</body>
</html>`;
}

/**
 * Neutralizes spreadsheet formula injection (CSV/XLSX) for untrusted text fields.
 */
export function safeExcelCell(value) {
  if (value === null || value === undefined) return '';
  if (typeof value === 'number') return Number.isFinite(value) ? value : '';
  const s = String(value).replace(/\r\n/g, ' ').replace(/[\r\n]/g, ' ').trim();
  if (!s) return '';
  return /^[=+\-@\t]/.test(s) ? `'${s}` : s;
}

function normalizeIsoDay(val) {
  const s = String(val || '').trim();
  const m = s.match(/^(\d{4}-\d{2}-\d{2})/);
  return m ? m[1] : '';
}

function formatCategoryMarathi(cat) {
  const c = String(cat || '').trim().toUpperCase();
  if (c === 'A') return 'श्रेणी A — पिण्यास योग्य (Potable)';
  if (c === 'B') return 'श्रेणी B — मर्यादेबाहेर (उपचाराने योग्य)';
  if (c === 'C') return 'श्रेणी C — अपिण्यायोग्य (Non-Potable)';
  return 'प्रलंबित (Pending)';
}

/**
 * Builds batch / dispatch-date-wise Government-format Chemical Register data.
 * Joins Chemical (-CHEM) examinations with parent samples, private Drive reports,
 * and BIS 10500:2012 chemical analytical records.
 */
export function groupChemicalRegisterByBatchDate(samples = [], examinations = [], reports = [], chemicalResults = [], filters = {}) {
  const sampleMap = new Map((samples || []).map((s) => [s.sample_id, s]));
  const reportByExam = new Map();
  (reports || []).forEach((r) => {
    if (r && r.examination_id && r.is_active !== false && !reportByExam.has(r.examination_id)) {
      reportByExam.set(r.examination_id, r);
    }
  });
  const chemResultByExam = new Map((chemicalResults || []).map((c) => [c.examination_id, c]));

  const subFilter = String(filters.subcenter || '').trim().toLowerCase();
  const fromDate = normalizeIsoDay(filters.fromDate);
  const toDate = normalizeIsoDay(filters.toDate);
  const categoryFilter = String(filters.category || '').trim().toUpperCase();
  const search = String(filters.search || '').trim().toLowerCase();

  const chemExams = (examinations || []).filter((e) => e && e.examination_type === 'Chemical');

  const joined = [];
  chemExams.forEach((exam) => {
    const sample = sampleMap.get(exam.sample_id) || {};
    const rep = reportByExam.get(exam.examination_id) || null;
    const result = chemResultByExam.get(exam.examination_id) || null;
    const dispatchDay = normalizeIsoDay(exam.dispatch_date || exam.dispatched_at);
    const collectionDay = normalizeIsoDay(sample.collection_date);
    const batchDate = dispatchDay || collectionDay || 'UNDATED';
    const reportCategory = String(result?.remark_category || '').trim().toUpperCase();

    if (subFilter && String(sample.subcenter_name || '').trim().toLowerCase() !== subFilter) return;
    const refDate = dispatchDay || collectionDay;
    if (fromDate && (!refDate || refDate < fromDate)) return;
    if (toDate && (!refDate || refDate > toDate)) return;
    if (categoryFilter === 'PENDING') {
      if (reportCategory === 'A' || reportCategory === 'B' || reportCategory === 'C') return;
    } else if (categoryFilter && reportCategory !== categoryFilter) {
      return;
    }
    if (search) {
      const hay = [
        exam.sample_id,
        exam.examination_id,
        sample.subcenter_name,
        sample.village,
        sample.water_source_name,
        sample.water_source_code,
        sample.water_source_type,
        result?.lab_ref_no,
        result?.remarks_text,
        rep?.file_name
      ].filter(Boolean).join(' ').toLowerCase();
      if (!hay.includes(search)) return;
    }

    const reportViewPath = rep?.drive_file_id ? `/api/water-samples/reports/${encodeURIComponent(rep.drive_file_id)}/view` : '';
    const reportDownloadPath = rep?.drive_file_id ? `/api/water-samples/reports/${encodeURIComponent(rep.drive_file_id)}/download` : '';
    const aboveList = Array.isArray(result?.parameters_above_desirable) ? result.parameters_above_desirable : [];
    const exceedList = Array.isArray(result?.parameters_exceeding_permissible) ? result.parameters_exceeding_permissible : [];

    joined.push({
      batchDate,
      sampleId: exam.sample_id || '',
      examinationId: exam.examination_id || '',
      subcenterName: sample.subcenter_name || '',
      village: sample.village || '',
      waterSourceCode: sample.water_source_code || '',
      waterSourceName: sample.water_source_name || '',
      waterSourceType: sample.water_source_type || '',
      collectionDate: collectionDay,
      dispatchDate: dispatchDay,
      labName: result?.lab_name || exam.lab_name || 'जिल्हा सार्वजनिक आरोग्य प्रयोगशाळा, लातूर',
      status: exam.status || 'Pending',
      labRefNo: result?.lab_ref_no || '',
      reportDate: normalizeIsoDay(result?.report_date),
      dateOfReceipt: normalizeIsoDay(result?.date_of_receipt),
      remarkCategory: reportCategory,
      categoryLabel: formatCategoryMarathi(reportCategory),
      chemicalResult: result?.chemical_result || '',
      remarksText: result?.remarks_text || '',
      parametersAboveDesirable: aboveList,
      parametersExceedingPermissible: exceedList,
      ph: result?.ph ?? '',
      turbidity: result?.turbidity ?? '',
      tds: result?.tds ?? '',
      totalHardness: result?.total_hardness ?? '',
      alkalinity: result?.alkalinity ?? '',
      chlorides: result?.chlorides ?? '',
      nitrates: result?.nitrates ?? '',
      iron: result?.iron ?? '',
      fluoride: result?.fluoride ?? '',
      physicalAppearance: result?.physical_appearance ?? '',
      odour: result?.odour ?? '',
      hasReportFile: Boolean(rep),
      reportFileName: rep?.file_name || '',
      reportDriveFileId: rep?.drive_file_id || '',
      reportMimeType: rep?.mime_type || '',
      reportViewPath,
      reportDownloadPath
    });
  });

  // Group by batchDate (newest date first; UNDATED last)
  const batchMap = new Map();
  joined.forEach((row) => {
    const key = row.batchDate || 'UNDATED';
    if (!batchMap.has(key)) batchMap.set(key, []);
    batchMap.get(key).push(row);
  });

  const sortedDates = [...batchMap.keys()].sort((a, b) => {
    if (a === 'UNDATED') return 1;
    if (b === 'UNDATED') return -1;
    return b.localeCompare(a);
  });

  const batches = sortedDates.map((dateKey, idx) => {
    const rows = batchMap.get(dateKey)
      .sort((a, b) => a.examinationId.localeCompare(b.examinationId))
      .map((r, rIdx) => ({ ...r, srNo: rIdx + 1 }));
    const uploadedCount = rows.filter((r) => r.hasReportFile).length;
    const catACount = rows.filter((r) => r.remarkCategory === 'A').length;
    const catBCount = rows.filter((r) => r.remarkCategory === 'B').length;
    const catCCount = rows.filter((r) => r.remarkCategory === 'C').length;
    return {
      batchCode: dateKey === 'UNDATED' ? `BATCH-PENDING` : `CHEM-${dateKey.replace(/-/g, '')}`,
      batchNumber: sortedDates.length - idx,
      batchDate: dateKey,
      batchDateDisplay: dateKey === 'UNDATED' ? 'पाठवणी दिनांक प्रलंबित' : formatShortDate(dateKey),
      labName: rows[0]?.labName || 'जिल्हा सार्वजनिक आरोग्य प्रयोगशाळा, लातूर',
      sampleCount: rows.length,
      uploadedCount,
      pendingCount: rows.length - uploadedCount,
      catACount,
      catBCount,
      catCCount,
      rows
    };
  });

  const summary = {
    totalSamples: joined.length,
    batchCount: batches.length,
    reportsRecorded: joined.filter((r) => Boolean(r.remarkCategory)).length,
    reportsUploaded: joined.filter((r) => r.hasReportFile).length,
    pendingReports: joined.filter((r) => !r.hasReportFile && !r.remarkCategory).length,
    categoryA: joined.filter((r) => r.remarkCategory === 'A').length,
    categoryB: joined.filter((r) => r.remarkCategory === 'B').length,
    categoryC: joined.filter((r) => r.remarkCategory === 'C').length
  };

  return { batches, rows: batches.flatMap((b) => b.rows), summary };
}

/**
 * Generates an official Maharashtra Government A4 Landscape printable HTML register
 * for Chemical Water Sample Testing (रासायनिक पाणी नमुना पाठवणी व तपासणी नोंदवही).
 */
export function buildChemicalRegisterPrintHtml(registerData, filters = {}) {
  const { batches = [], summary = {} } = registerData || {};
  const todayStr = formatShortDate(new Date().toISOString().slice(0, 10));
  const filterBits = [];
  if (filters.subcenter) filterBits.push(`उपकेंद्र: ${escapeHtml(filters.subcenter)}`);
  if (filters.fromDate || filters.toDate) {
    filterBits.push(`कालावधी: ${escapeHtml(formatShortDate(filters.fromDate || ''))} ते ${escapeHtml(formatShortDate(filters.toDate || ''))}`);
  }
  if (filters.category) filterBits.push(`श्रेणी: ${escapeHtml(filters.category)}`);
  if (filters.search) filterBits.push(`शोध: ${escapeHtml(filters.search)}`);
  const filterLine = filterBits.length ? filterBits.join(' &nbsp;|&nbsp; ') : 'सर्व नोंदी (All Records)';

  const batchSectionsHtml = batches.length === 0
    ? '<div class="empty-box">निवडलेल्या फिल्टरनुसार कोणतीही रासायनिक नमुना नोंद उपलब्ध नाही.</div>'
    : batches.map((b) => {
      const trs = b.rows.map((r) => {
        const paramParts = [];
        if (r.ph !== '') paramParts.push(`pH: ${r.ph}`);
        if (r.turbidity !== '') paramParts.push(`Turb: ${r.turbidity}`);
        if (r.tds !== '') paramParts.push(`TDS: ${r.tds}`);
        if (r.totalHardness !== '') paramParts.push(`TH: ${r.totalHardness}`);
        if (r.alkalinity !== '') paramParts.push(`Alk: ${r.alkalinity}`);
        if (r.chlorides !== '') paramParts.push(`Cl: ${r.chlorides}`);
        if (r.nitrates !== '') paramParts.push(`NO3: ${r.nitrates}`);
        if (r.iron !== '') paramParts.push(`Fe: ${r.iron}`);
        if (r.fluoride !== '') paramParts.push(`F: ${r.fluoride}`);
        const paramSummary = paramParts.length ? escapeHtml(paramParts.join(' | ')) : '—';
        const catClass = r.remarkCategory === 'A' ? 'cat-a' : r.remarkCategory === 'B' ? 'cat-b' : r.remarkCategory === 'C' ? 'cat-c' : 'cat-p';
        const exceedNote = [
          ...(r.parametersExceedingPermissible || []).map((p) => `अतिरेक: ${p}`),
          ...(r.parametersAboveDesirable || []).map((p) => `मर्यादेबाहेर: ${p}`)
        ];
        return `<tr>
          <td class="tc">${r.srNo}</td>
          <td class="mono">${escapeHtml(r.sampleId)}<br><small>${escapeHtml(r.examinationId)}</small></td>
          <td><b>${escapeHtml(r.village)}</b><br><small>${escapeHtml(r.subcenterName)}</small></td>
          <td>${escapeHtml(r.waterSourceName)}<br><small>${escapeHtml(r.waterSourceType || '—')}</small></td>
          <td class="tc">${escapeHtml(formatShortDate(r.collectionDate))}</td>
          <td class="tc">${escapeHtml(formatShortDate(r.dispatchDate))}<br><small>${escapeHtml(r.labName)}</small></td>
          <td class="tc">${escapeHtml(r.labRefNo || '—')}<br><small>${escapeHtml(formatShortDate(r.reportDate))}</small></td>
          <td class="params-cell">${paramSummary}</td>
          <td class="tc"><span class="cat-badge ${catClass}">${escapeHtml(r.remarkCategory ? `श्रेणी ${r.remarkCategory}` : 'प्रलंबित')}</span>${exceedNote.length ? `<div class="note-txt">${escapeHtml(exceedNote.join(', '))}</div>` : ''}</td>
          <td class="tc">${r.hasReportFile ? `अपलोड ✔<br><small>${escapeHtml(r.reportFileName)}</small>` : escapeHtml(r.status || 'प्रलंबित')}</td>
        </tr>`;
      }).join('');

      return `<section class="batch-sec">
        <div class="batch-hdr">
          <span><strong>बॅच क्र.:</strong> ${escapeHtml(b.batchCode)} &nbsp;|&nbsp; <strong>पाठवणी दिनांक:</strong> ${escapeHtml(b.batchDateDisplay)} &nbsp;|&nbsp; <strong>प्रयोगशाळा:</strong> ${escapeHtml(b.labName)}</span>
          <span>एकूण: <b>${b.sampleCount}</b> &nbsp;|&nbsp; अपलोड: <b>${b.uploadedCount}</b> &nbsp;|&nbsp; A:${b.catACount} B:${b.catBCount} C:${b.catCCount}</span>
        </div>
        <table>
          <thead>
            <tr>
              <th style="width:4%;">अ.क्र.</th>
              <th style="width:11%;">नमुना ID / -CHEM</th>
              <th style="width:10%;">गाव / उपकेंद्र</th>
              <th style="width:14%;">जलस्त्रोत व प्रकार</th>
              <th style="width:8%;">संकलन दि.</th>
              <th style="width:11%;">पाठवणी दि. व लॅब</th>
              <th style="width:10%;">अहवाल क्र. / दि.</th>
              <th style="width:14%;">BIS 10500 घटक</th>
              <th style="width:10%;">निष्कर्ष / श्रेणी</th>
              <th style="width:8%;">अहवाल स्थिती</th>
            </tr>
          </thead>
          <tbody>${trs}</tbody>
        </table>
      </section>`;
    }).join('');

  return `<!DOCTYPE html>
<html lang="mr">
<head>
  <meta charset="UTF-8">
  <title>रासायनिक पाणी नमुना पाठवणी व तपासणी नोंदवही — प्रा. आ. केंद्र, भादा</title>
  <style>
    @page { size: A4 landscape; margin: 9mm; }
    * { box-sizing: border-box; }
    body { font-family: "Noto Sans Devanagari", "Segoe UI", Arial, sans-serif; color: #0f172a; margin: 0; padding: 14px; font-size: 10px; background: #fff; }
    .toolbar { display: flex; justify-content: flex-end; gap: 8px; margin-bottom: 10px; }
    .btn { background: #b45309; color: #fff; border: none; border-radius: 6px; padding: 6px 14px; font-size: 11px; font-weight: 700; cursor: pointer; }
    .masthead { border: 2px solid #1e293b; border-bottom: 3px double #1e293b; padding: 10px 14px; text-align: center; margin-bottom: 10px; background: #fffbeb; }
    .masthead .govt { font-size: 11px; font-weight: 700; color: #78350f; letter-spacing: 0.04em; }
    .masthead .phc { font-size: 13px; font-weight: 800; color: #0f172a; margin-top: 2px; }
    .masthead h1 { font-size: 15px; font-weight: 800; margin: 4px 0 2px 0; color: #92400e; }
    .masthead .sub { font-size: 9.5px; color: #334155; }
    .summary-bar { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 6px; border: 1px solid #cbd5e1; background: #f8fafc; padding: 6px 10px; margin-bottom: 10px; font-size: 10px; }
    .batch-sec { margin-bottom: 12px; page-break-inside: avoid; }
    .batch-hdr { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 6px; background: #fef3c7; border: 1px solid #d97706; border-bottom: none; padding: 5px 8px; font-size: 9.5px; color: #78350f; }
    table { width: 100%; border-collapse: collapse; font-size: 9px; }
    th, td { border: 1px solid #475569; padding: 4px 5px; vertical-align: top; text-align: left; }
    th { background: #f1f5f9; font-weight: 800; text-align: center; font-size: 8.5px; }
    .tc { text-align: center; }
    .mono { font-family: ui-monospace, Menlo, Consolas, monospace; font-size: 8.2px; }
    .params-cell { font-size: 8px; line-height: 1.3; color: #1e293b; }
    .cat-badge { display: inline-block; padding: 1px 5px; border-radius: 3px; font-weight: 800; font-size: 8px; border: 1px solid transparent; }
    .cat-a { background: #dcfce7; color: #166534; border-color: #86efac; }
    .cat-b { background: #fef3c7; color: #92400e; border-color: #fcd34d; }
    .cat-c { background: #fee2e2; color: #991b1b; border-color: #fca5a5; }
    .cat-p { background: #f1f5f9; color: #475569; border-color: #cbd5e1; }
    .note-txt { font-size: 7.5px; color: #7c2d12; margin-top: 2px; }
    .empty-box { border: 1px dashed #94a3b8; padding: 24px; text-align: center; color: #475569; font-size: 11px; }
    .sig-row { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 20px; margin-top: 28px; padding: 0 12px; font-size: 10px; font-weight: 700; page-break-inside: avoid; }
    .sig-box { text-align: center; flex: 1 1 210px; min-width: 180px; }
    .sig-line { margin-top: 26px; border-top: 1px solid #0f172a; padding-top: 4px; }
    @media print { .toolbar { display: none; } body { padding: 0; } .sig-row { flex-wrap: nowrap; padding: 0 24px; } }
  </style>
</head>
<body>
  <div class="toolbar">
    <button type="button" class="btn" onclick="window.print()">🖨️ प्रिंट करा / PDF सेव्ह करा</button>
  </div>
  <div class="masthead">
    <div class="govt">महाराष्ट्र शासन • सार्वजनिक आरोग्य विभाग (Maharashtra Govt. Public Health Department)</div>
    <div class="phc">प्राथमिक आरोग्य केंद्र, भादा, ता. औसा, जि. लातूर</div>
    <h1>रासायनिक पाणी नमुना पाठवणी व तपासणी नोंदवही (BIS 10500 : 2012)</h1>
    <div class="sub">फिल्टर: ${filterLine} &nbsp;|&nbsp; छपाई दिनांक: ${escapeHtml(todayStr)} &nbsp;|&nbsp; स्वतंत्र रासायनिक विभाग (Chemical Only)</div>
  </div>
  <div class="summary-bar">
    <span><strong>एकूण नमुने:</strong> ${summary.totalSamples || 0}</span>
    <span><strong>बॅच संख्या:</strong> ${summary.batchCount || 0}</span>
    <span><strong>अहवाल अपलोड:</strong> ${summary.reportsUploaded || 0}</span>
    <span><strong>प्रलंबित:</strong> ${summary.pendingReports || 0}</span>
    <span><strong>श्रेणी A (पिण्यास योग्य):</strong> ${summary.categoryA || 0}</span>
    <span><strong>श्रेणी B (मर्यादेबाहेर):</strong> ${summary.categoryB || 0}</span>
    <span><strong>श्रेणी C (अपिण्यायोग्य):</strong> ${summary.categoryC || 0}</span>
  </div>
  ${batchSectionsHtml}
  <div class="sig-row">
    <div class="sig-box"><div class="sig-line">तयार करणार — आरोग्य सेवक / पर्यवेक्षक</div></div>
    <div class="sig-box"><div class="sig-line">तपासणी व प्रमाणित करणार — वैद्यकीय अधिकारी, प्रा. आ. केंद्र, भादा</div></div>
  </div>
</body>
</html>`;
}

