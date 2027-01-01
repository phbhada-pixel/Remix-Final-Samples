/**
 * Independent NWBDCP Dual Water Sample Testing Workflow — Pure Domain Logic
 * Supports mandatory Bacteriological (BIO) and Chemical (CHEM) examinations
 * for every registered Water Sample. Decoupled for unit testing.
 */

export const EXAMINATION_TYPES = Object.freeze({
  BACTERIOLOGICAL: 'Bacteriological',
  CHEMICAL: 'Chemical'
});

export const EXAMINATION_META = Object.freeze({
  Bacteriological: Object.freeze({
    type: 'Bacteriological',
    suffix: 'BIO',
    marathi: 'जैविक तपासणी',
    english: 'Bacteriological Examination',
    folderName: 'Bacteriological',
    parameters: 'Total Coliform, Thermotolerant Coliform (E. coli), H2S / MPN Count',
    containerNote: 'Sterile 250 ml glass/polypropylene bottle (keep chilled at 4°C, deliver within 6 hrs).'
  }),
  Chemical: Object.freeze({
    type: 'Chemical',
    suffix: 'CHEM',
    marathi: 'रासायनिक तपासणी',
    english: 'Chemical Examination',
    folderName: 'Chemical',
    parameters: 'pH, Turbidity, TDS, Hardness, Chloride, Fluoride, Nitrate, Iron, Residual Chlorine',
    containerNote: 'Clean 1000 ml plastic bottle rinsed 3× with source water (no headspace).'
  })
});

export const EXAMINATION_STATUSES = Object.freeze([
  'Pending',
  'Form Generated',
  'Sticker Printed',
  'Sent to Laboratory',
  'Report Received',
  'Report Uploaded',
  'Completed'
]);

export const WORKFLOW_STATUSES = Object.freeze([
  'Pending',
  'In Progress',
  'Source Selected',
  'Form Generated',
  'Sticker Printed',
  'Sent to Laboratory',
  'Report Received',
  'Report Uploaded',
  'Completed'
]);

export const EXAMINATION_ALLOWED_TRANSITIONS = Object.freeze({
  'Pending': ['Form Generated', 'Sticker Printed', 'Sent to Laboratory'],
  'Form Generated': ['Form Generated', 'Sticker Printed', 'Sent to Laboratory'],
  'Sticker Printed': ['Form Generated', 'Sticker Printed', 'Sent to Laboratory'],
  'Sent to Laboratory': ['Report Received', 'Report Uploaded'],
  'Report Received': ['Report Uploaded'],
  'Report Uploaded': ['Report Uploaded', 'Completed'],
  'Completed': []
});

export const ALLOWED_REPORT_FORMATS = Object.freeze({
  pdf: 'application/pdf',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png'
});

export const MAX_REPORT_BYTES = 15 * 1024 * 1024; // 15 MB
export const SAMPLE_ID_REGEX = /^[A-Za-z0-9_-]{6,64}$/;
export const EXAMINATION_ID_REGEX = /^[A-Za-z0-9_-]{6,80}$/;
export const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

export function isValidSampleId(sampleId) {
  return SAMPLE_ID_REGEX.test(String(sampleId || '').trim());
}

export function isValidExaminationId(examId) {
  return EXAMINATION_ID_REGEX.test(String(examId || '').trim());
}

export function isValidIsoDate(dateStr) {
  const s = String(dateStr || '').trim();
  if (!ISO_DATE_REGEX.test(s)) return false;
  const parsed = new Date(`${s}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === s;
}

export function normalizeExaminationType(rawType, examinationId = '') {
  const s = String(rawType || '').trim().toLowerCase();
  if (s === 'bacteriological' || s === 'bio') return EXAMINATION_TYPES.BACTERIOLOGICAL;
  if (s === 'chemical' || s === 'chem') return EXAMINATION_TYPES.CHEMICAL;
  const eid = String(examinationId || '').trim().toUpperCase();
  if (eid.endsWith('-BIO')) return EXAMINATION_TYPES.BACTERIOLOGICAL;
  if (eid.endsWith('-CHEM')) return EXAMINATION_TYPES.CHEMICAL;
  return '';
}

export function isValidExaminationStatus(status) {
  return EXAMINATION_STATUSES.includes(String(status || '').trim());
}

export function canTransitionStatus(fromStatus, toStatus) {
  const from = String(fromStatus || '').trim();
  const to = String(toStatus || '').trim();
  if (!Object.prototype.hasOwnProperty.call(EXAMINATION_ALLOWED_TRANSITIONS, from)) return false;
  return EXAMINATION_ALLOWED_TRANSITIONS[from].includes(to);
}

export function buildExaminationIds(sampleId) {
  const base = String(sampleId || '').trim();
  return {
    bacteriological: `${base}-BIO`,
    chemical: `${base}-CHEM`
  };
}

/**
 * Automatically creates the two mandatory independent examination payloads
 * for every newly registered water sample.
 */
export function buildDualExaminationRecords(sampleId, actor = 'PHC Staff') {
  const cleanId = String(sampleId || '').trim();
  const ids = buildExaminationIds(cleanId);
  const cleanActor = sanitizeActor(actor);
  return [
    {
      sample_id: cleanId,
      examination_id: ids.bacteriological,
      examination_type: EXAMINATION_TYPES.BACTERIOLOGICAL,
      status: 'Pending',
      created_by: cleanActor
    },
    {
      sample_id: cleanId,
      examination_id: ids.chemical,
      examination_type: EXAMINATION_TYPES.CHEMICAL,
      status: 'Pending',
      created_by: cleanActor
    }
  ];
}

export function buildSingleExaminationRecord(sampleId, examType, actor = 'PHC Staff') {
  const cleanId = String(sampleId || '').trim();
  const normalizedType = normalizeExaminationType(examType);
  if (!normalizedType) {
    throw new Error('Valid examinationType (Bacteriological or Chemical) is required.');
  }
  const ids = buildExaminationIds(cleanId);
  const cleanActor = sanitizeActor(actor);
  const isBio = normalizedType === EXAMINATION_TYPES.BACTERIOLOGICAL;
  return {
    sample_id: cleanId,
    examination_id: isBio ? ids.bacteriological : ids.chemical,
    examination_type: normalizedType,
    status: 'Pending',
    created_by: cleanActor
  };
}

/**
 * Overall Sample Completion Logic:
 *   - Independent single-exam sample (only BIO or only CHEM record exists):
 *       'Completed' as soon as that examination's report is uploaded.
 *   - Dual-exam sample (both BIO and CHEM records exist):
 *       'Completed' ONLY when BOTH reports are uploaded.
 */
export function deriveOverallSampleStatus(bioExam, chemExam, hasBioReport = null, hasChemReport = null) {
  const hasBioRecord = Boolean(bioExam);
  const hasChemRecord = Boolean(chemExam);
  const bioStatus = String(bioExam?.status || 'Pending').trim();
  const chemStatus = String(chemExam?.status || 'Pending').trim();
  const bioUploaded = hasBioReport !== null
    ? Boolean(hasBioReport)
    : (bioStatus === 'Report Uploaded' || bioStatus === 'Completed' || Boolean(bioExam?.activeReport));
  const chemUploaded = hasChemReport !== null
    ? Boolean(hasChemReport)
    : (chemStatus === 'Report Uploaded' || chemStatus === 'Completed' || Boolean(chemExam?.activeReport));

  if (hasChemRecord && !hasBioRecord) {
    if (chemUploaded) return 'Completed';
    return chemStatus !== 'Pending' ? 'In Progress' : 'Pending';
  }
  if (hasBioRecord && !hasChemRecord) {
    if (bioUploaded) return 'Completed';
    return bioStatus !== 'Pending' ? 'In Progress' : 'Pending';
  }

  if (bioUploaded && chemUploaded) {
    return 'Completed';
  }
  if (bioUploaded || chemUploaded || bioStatus !== 'Pending' || chemStatus !== 'Pending') {
    return 'In Progress';
  }
  return 'Pending';
}

export function sanitizeActor(rawActor, fallback = 'PHC Staff') {
  const cleaned = String(rawActor || '')
    .replace(/[\r\n\t<>]/g, ' ')
    .trim()
    .slice(0, 80);
  return cleaned || fallback;
}

export function sanitizeText(raw, maxLen = 300) {
  return String(raw == null ? '' : raw)
    .replace(/\r\n/g, '\n')
    .trim()
    .slice(0, maxLen);
}

export function escapeHtml(value) {
  return String(value == null ? '' : value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function formatBytesDisplay(bytes) {
  const n = Number(bytes) || 0;
  if (n >= 1024 * 1024) return `${(n / (1024 * 1024)).toFixed(2)} MB`;
  if (n >= 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${Math.max(0, Math.round(n))} B`;
}

export function formatDateDisplay(isoDate) {
  const s = String(isoDate || '').trim();
  const match = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!match) return s || '—';
  return `${match[3]}-${match[2]}-${match[1]}`;
}

/**
 * Generates a unique common Sample ID in the requested format: WS-YYYY-NNN
 * (e.g., WS-2026-001, WS-2026-002 ...), avoiding all collisions in existingIds.
 */
export function generateUniqueSampleId(collectionDate, existingIds = new Set(), sequenceHint = 1) {
  const year = isValidIsoDate(collectionDate)
    ? collectionDate.slice(0, 4)
    : String(new Date().getFullYear());

  const used = existingIds instanceof Set ? existingIds : new Set(existingIds || []);
  let maxExisting = 0;
  const prefix = `WS-${year}-`;
  for (const id of used) {
    const s = String(id || '');
    if (s.startsWith(prefix)) {
      const m = s.slice(prefix.length).match(/^(\d+)/);
      if (m) {
        const n = parseInt(m[1], 10);
        if (n > maxExisting) maxExisting = n;
      }
    }
  }

  let seq = Math.max(maxExisting + 1, Number(sequenceHint) || 1);
  for (let i = 0; i < 99999; i++) {
    const candidate = `${prefix}${String(seq).padStart(3, '0')}`;
    if (!used.has(candidate)) {
      used.add(candidate);
      return candidate;
    }
    seq++;
  }
  const fallback = `${prefix}${Date.now().toString().slice(-5)}`;
  used.add(fallback);
  return fallback;
}

export function findDuplicateRegistration(existingSamples, waterSourceId, collectionDate) {
  const targetSource = String(waterSourceId || '').trim();
  const targetDate = String(collectionDate || '').trim().slice(0, 10);
  if (!targetSource || !targetDate) return null;

  return (Array.isArray(existingSamples) ? existingSamples : []).find((s) => {
    const sid = String(s.water_source_id || s.waterSourceId || '').trim();
    const dt = String(s.collection_date || s.collectionDate || '').trim().slice(0, 10);
    return sid === targetSource && dt === targetDate;
  }) || null;
}

export function filterWaterSamples(samples, filters = {}) {
  const list = Array.isArray(samples) ? samples : [];
  const subcenterFilter = String(filters.subcenter || filters.subcenterId || '').trim().toLowerCase();
  const statusFilter = String(filters.status || '').trim();
  const fromDate = isValidIsoDate(filters.fromDate) ? filters.fromDate : '';
  const toDate = isValidIsoDate(filters.toDate) ? filters.toDate : '';
  const search = String(filters.search || '').trim().toLowerCase();

  return list.filter((s) => {
    const subId = String(s.subcenter_id || s.subcenterId || '').trim().toLowerCase();
    const subName = String(s.subcenter_name || s.subcenterName || '').trim().toLowerCase();
    const cDate = String(s.collection_date || s.collectionDate || '').trim().slice(0, 10);
    const overallStatus = String(s.overallStatus || s.status || '').trim();

    if (subcenterFilter && subId !== subcenterFilter && subName !== subcenterFilter) {
      return false;
    }
    if (statusFilter && overallStatus !== statusFilter) {
      return false;
    }
    if (fromDate && (!cDate || cDate < fromDate)) {
      return false;
    }
    if (toDate && (!cDate || cDate > toDate)) {
      return false;
    }
    if (search) {
      const hay = [
        s.sample_id || s.sampleId,
        s.subcenter_name || s.subcenterName,
        s.village,
        s.water_source_name || s.waterSourceName,
        s.water_source_code || s.waterSourceCode,
        s.bacteriological?.examination_id,
        s.chemical?.examination_id,
        overallStatus
      ]
        .join(' ')
        .toLowerCase();
      if (!hay.includes(search)) return false;
    }
    return true;
  });
}

/**
 * Enriches samples with both independent examinations and computes all 8 Dual Testing KPIs.
 */
export function computeDualDashboardMetrics(samples, examinations = [], reports = [], filters = {}) {
  const examsBySample = new Map();
  for (const exam of Array.isArray(examinations) ? examinations : []) {
    const key = exam.sample_id;
    if (!examsBySample.has(key)) examsBySample.set(key, {});
    const bucket = examsBySample.get(key);
    if (exam.examination_type === EXAMINATION_TYPES.BACTERIOLOGICAL) bucket.bio = exam;
    else if (exam.examination_type === EXAMINATION_TYPES.CHEMICAL) bucket.chem = exam;
  }

  const reportByExam = new Map();
  for (const rep of Array.isArray(reports) ? reports : []) {
    if (rep.is_active !== false && rep.examination_id) {
      reportByExam.set(rep.examination_id, rep);
    }
  }

  const enrichedAll = (Array.isArray(samples) ? samples : []).map((s) => {
    const bucket = examsBySample.get(s.sample_id) || {};
    const bioExam = bucket.bio ? { ...bucket.bio, activeReport: reportByExam.get(bucket.bio.examination_id) || null } : null;
    const chemExam = bucket.chem ? { ...bucket.chem, activeReport: reportByExam.get(bucket.chem.examination_id) || null } : null;
    const overallStatus = (bioExam || chemExam)
      ? deriveOverallSampleStatus(bioExam, chemExam, Boolean(bioExam?.activeReport), Boolean(chemExam?.activeReport))
      : String(s.status || 'Pending');
    return {
      ...s,
      bacteriological: bioExam,
      chemical: chemExam,
      overallStatus
    };
  });

  const filtered = filterWaterSamples(enrichedAll, filters);

  const metrics = {
    totalWaterSamples: filtered.length,
    totalBacteriologicalExaminations: 0,
    totalChemicalExaminations: 0,
    bacteriologicalReportsPending: 0,
    chemicalReportsPending: 0,
    bacteriologicalReportsUploaded: 0,
    chemicalReportsUploaded: 0,
    fullyCompletedSamples: 0,
    inProgressSamples: 0,
    // Backward-compatible summary fields
    totalSamples: filtered.length,
    completedSamples: 0
  };

  for (const s of filtered) {
    if (s.bacteriological) {
      metrics.totalBacteriologicalExaminations++;
      if (s.bacteriological.activeReport) {
        metrics.bacteriologicalReportsUploaded++;
      } else {
        metrics.bacteriologicalReportsPending++;
      }
    }
    if (s.chemical) {
      metrics.totalChemicalExaminations++;
      if (s.chemical.activeReport) {
        metrics.chemicalReportsUploaded++;
      } else {
        metrics.chemicalReportsPending++;
      }
    }
    if (s.overallStatus === 'Completed') {
      metrics.fullyCompletedSamples++;
      metrics.completedSamples++;
    } else if (s.overallStatus === 'In Progress') {
      metrics.inProgressSamples++;
    }
  }

  return {
    metrics,
    samples: filtered
  };
}

/**
 * Validates report file extension and binary magic bytes strictly for PDF, JPG, JPEG, PNG.
 */
export function validateWaterReportFile({ fileName, buffer, mimeTypeHint = '' }) {
  const cleanName = sanitizeText(fileName, 160);
  const extMatch = cleanName.match(/\.([a-zA-Z0-9]+)$/);
  const ext = extMatch ? extMatch[1].toLowerCase() : '';
  if (!ext || !ALLOWED_REPORT_FORMATS[ext]) {
    return {
      valid: false,
      code: 'INVALID_FILE_TYPE',
      error: `Invalid file type (${ext ? '.' + ext : 'unknown'}). Allowed formats: PDF, JPG, JPEG, PNG.`
    };
  }
  if (!buffer || !Buffer.isBuffer(buffer) || buffer.length === 0) {
    return { valid: false, code: 'EMPTY_FILE', error: 'Report file is empty.' };
  }
  if (buffer.length > MAX_REPORT_BYTES) {
    return {
      valid: false,
      code: 'FILE_TOO_LARGE',
      error: `File size (${formatBytesDisplay(buffer.length)}) exceeds the 15 MB limit.`
    };
  }
  if (buffer.length < 4) {
    return { valid: false, code: 'INVALID_SIGNATURE', error: 'File content is too short or corrupted.' };
  }

  const [b0, b1, b2, b3] = [buffer[0], buffer[1], buffer[2], buffer[3]];
  let sigValid = false;
  if (ext === 'pdf') sigValid = b0 === 0x25 && b1 === 0x50 && b2 === 0x44 && b3 === 0x46;
  else if (ext === 'jpg' || ext === 'jpeg') sigValid = b0 === 0xFF && b1 === 0xD8 && b2 === 0xFF;
  else if (ext === 'png') sigValid = b0 === 0x89 && b1 === 0x50 && b2 === 0x4E && b3 === 0x47;

  if (!sigValid) {
    return {
      valid: false,
      code: 'INVALID_SIGNATURE',
      error: `File content does not match a genuine .${ext.toUpperCase()} file.`
    };
  }

  const canonicalMime = ALLOWED_REPORT_FORMATS[ext];
  if (mimeTypeHint && String(mimeTypeHint).trim()) {
    const normHint = String(mimeTypeHint).trim().toLowerCase();
    const compatible = normHint === canonicalMime || (ext === 'jpg' && normHint === 'image/jpg');
    if (!compatible && normHint !== 'application/octet-stream') {
      return {
        valid: false,
        code: 'MIME_MISMATCH',
        error: `Declared MIME type (${normHint}) does not match file extension (.${ext}).`
      };
    }
  }

  return {
    valid: true,
    ext,
    mimeType: canonicalMime,
    fileName: cleanName.replace(/[|\r\n/\\]/g, '_'),
    fileSizeBytes: buffer.length,
    fileSizeDisplay: formatBytesDisplay(buffer.length)
  };
}

/**
 * Generates separate printable A4 Test Request Form for Bacteriological OR Chemical examination.
 * All dynamic fields are strictly HTML-escaped.
 */
export function buildExaminationLabFormHtml(sample, examination, options = {}) {
  const examType = normalizeExaminationType(examination?.examination_type, examination?.examination_id) || EXAMINATION_TYPES.BACTERIOLOGICAL;
  const meta = EXAMINATION_META[examType];
  const isBio = examType === EXAMINATION_TYPES.BACTERIOLOGICAL;
  const accent = isBio ? '#004d40' : '#92400e';
  const accentSoft = isBio ? '#f0fdfa' : '#fffbeb';
  const accentBorder = isBio ? '#5eead4' : '#fcd34d';

  const labName = escapeHtml(options.labName || examination?.lab_name || sample?.lab_name || 'जिल्हा सार्वजनिक आरोग्य प्रयोगशाळा (DPHL)');
  const issueDate = escapeHtml(formatDateDisplay(options.issueDate || new Date().toISOString().slice(0, 10)));
  const preparedBy = escapeHtml(options.preparedBy || examination?.created_by || sample?.created_by || 'PHC Staff');
  const refNo = escapeHtml(options.refNo || `प्राआकें/भादा/${meta.suffix}/${new Date().getFullYear()}`);

  return `<!DOCTYPE html>
<html lang="mr">
<head>
  <meta charset="UTF-8">
  <title>${escapeHtml(meta.english)} Request Form — ${escapeHtml(examination?.examination_id || '')}</title>
  <style>
    @page { size: A4 portrait; margin: 14mm; }
    * { box-sizing: border-box; }
    body { font-family: 'Noto Sans Devanagari', 'Segoe UI', Arial, sans-serif; color: #0f172a; margin: 0; padding: 0; background: #fff; font-size: 12px; line-height: 1.5; }
    .sheet { width: 100%; max-width: 190mm; margin: 0 auto; padding: 8px 6px; }
    .gov-header { text-align: center; border-bottom: 3px solid ${accent}; padding-bottom: 10px; margin-bottom: 12px; }
    .gov-header h1 { font-size: 17px; margin: 0 0 2px; color: ${accent}; }
    .gov-header h2 { font-size: 14px; margin: 0 0 4px; color: #1e293b; }
    .type-pill { display: inline-block; background: ${accent}; color: #fff; font-size: 12px; font-weight: 700; padding: 3px 12px; border-radius: 4px; margin-top: 6px; letter-spacing: 0.3px; }
    .meta-row { display: flex; justify-content: space-between; margin: 10px 0; font-size: 12px; }
    .id-banner { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; background: ${accentSoft}; border: 1.5px solid ${accentBorder}; border-radius: 6px; padding: 10px 14px; margin: 12px 0; }
    .id-label { font-size: 10.5px; color: #475569; font-weight: 700; text-transform: uppercase; }
    .id-value { font-family: ui-monospace, Menlo, Consolas, monospace; font-size: 15px; font-weight: 800; color: ${accent}; }
    .subject { text-align: center; font-weight: 700; font-size: 13px; margin: 12px 0; padding: 7px 10px; background: ${accentSoft}; border-left: 4px solid ${accent}; }
    table { width: 100%; border-collapse: collapse; margin: 12px 0; font-size: 11.8px; }
    th, td { border: 1px solid #334155; padding: 7px 9px; text-align: left; vertical-align: top; }
    th { background: ${accentSoft}; color: ${accent}; font-weight: 700; width: 34%; }
    .note-box { border: 1px dashed ${accent}; background: #f8fafc; padding: 8px 12px; font-size: 11px; margin-top: 10px; border-radius: 4px; }
    .sig-row { display: flex; justify-content: space-between; margin-top: 40px; }
    .sig-box { width: 42%; text-align: center; font-size: 12px; }
    .sig-line { border-top: 1px solid #334155; padding-top: 5px; margin-top: 34px; font-weight: 700; }
    .footer-note { margin-top: 26px; font-size: 10.5px; color: #64748b; border-top: 1px solid #e2e8f0; padding-top: 6px; display: flex; justify-content: space-between; }
  </style>
</head>
<body>
  <div class="sheet">
    <div class="gov-header">
      <h1>महाराष्ट्र शासन — सार्वजनिक आरोग्य विभाग</h1>
      <h2>प्राथमिक आरोग्य केंद्र, भादा, ता. औसा, जि. लातूर</h2>
      <div class="type-pill">${escapeHtml(meta.english.toUpperCase())} (${escapeHtml(meta.marathi)})</div>
    </div>

    <div class="meta-row">
      <div><strong>जा.क्र.:</strong> ${refNo}</div>
      <div><strong>दिनांक:</strong> ${issueDate}</div>
    </div>

    <div class="id-banner">
      <div>
        <div class="id-label">Common Sample ID</div>
        <div class="id-value">${escapeHtml(sample?.sample_id || '—')}</div>
      </div>
      <div>
        <div class="id-label">${escapeHtml(meta.suffix)} Examination ID</div>
        <div class="id-value">${escapeHtml(examination?.examination_id || '—')}</div>
      </div>
    </div>

    <p style="margin: 8px 0;">
      प्रति, <strong>प्रयोगशाळा अधिकारी / जलतज्ज्ञ</strong>,<br>
      ${labName}
    </p>

    <div class="subject">विषय: पिण्याच्या पाण्याचा नमुना — <strong>${escapeHtml(meta.marathi)} (${escapeHtml(meta.english)})</strong> साठी पाठविणेबाबत.</div>

    <table>
      <tr><th>उपकेंद्र (Subcenter)</th><td>${escapeHtml(sample?.subcenter_name || '—')}</td></tr>
      <tr><th>गाव (Village)</th><td>${escapeHtml(sample?.village || '—')}</td></tr>
      <tr><th>जलस्त्रोताचे नाव (Water Source)</th><td>${escapeHtml(sample?.water_source_name || '—')} ${sample?.water_source_code ? `(${escapeHtml(sample.water_source_code)})` : ''}</td></tr>
      <tr><th>स्त्रोत प्रकार (Source Type)</th><td>${escapeHtml(sample?.water_source_type || '—')}</td></tr>
      <tr><th>नमुना संकलन दिनांक (Collection Date)</th><td>${escapeHtml(formatDateDisplay(sample?.collection_date))}</td></tr>
      <tr><th>तपासणी प्रकार (Examination Type)</th><td><strong>${escapeHtml(meta.english)} — ${escapeHtml(meta.marathi)}</strong></td></tr>
      <tr><th>अपेक्षित घटक (Parameters)</th><td>${escapeHtml(meta.parameters)}</td></tr>
      <tr><th>तयार करणारे (Prepared By)</th><td>${preparedBy}</td></tr>
      <tr><th>शेरा (Remarks)</th><td>${escapeHtml(examination?.remarks || sample?.remarks || '—')}</td></tr>
    </table>

    <div class="note-box">
      <strong>नमुना साठवणूक सूचना (Container &amp; Handling):</strong> ${escapeHtml(meta.containerNote)}
    </div>

    <div class="sig-row">
      <div class="sig-box">
        <div class="sig-line">आरोग्य सेवक / नमुना संकलक</div>
        <div>उपकेंद्र: ${escapeHtml(sample?.subcenter_name || '—')}</div>
      </div>
      <div class="sig-box">
        <div class="sig-line">वैद्यकीय अधिकारी</div>
        <div>प्राथमिक आरोग्य केंद्र, भादा</div>
      </div>
    </div>

    <div class="footer-note">
      <span>NWBDCP Dual Water Testing Workflow • ${escapeHtml(meta.suffix)} Form</span>
      <span>Printed: ${issueDate}</span>
    </div>
  </div>
</body>
</html>`;
}

/**
 * Generates clearly distinguished printable stickers for Bacteriological (teal BIO)
 * and Chemical (amber CHEM) examinations.
 */
export function buildExaminationStickersHtml(items) {
  const list = Array.isArray(items) ? items : [items].filter(Boolean);
  const cardsHtml = list.map(({ sample, examination }) => {
    const examType = normalizeExaminationType(examination?.examination_type, examination?.examination_id) || EXAMINATION_TYPES.BACTERIOLOGICAL;
    const meta = EXAMINATION_META[examType];
    const isBio = examType === EXAMINATION_TYPES.BACTERIOLOGICAL;
    return `
    <div class="sticker ${isBio ? 'sticker-bio' : 'sticker-chem'}">
      <div class="st-top">
        <span class="st-org">PHC BHADA • NWBDCP</span>
        <span class="st-badge">${escapeHtml(meta.suffix)} • ${escapeHtml(meta.marathi)}</span>
      </div>
      <div class="st-type">${escapeHtml(meta.english.toUpperCase())}</div>
      <div class="st-ids">
        <div><span class="k">Sample:</span> <strong class="mono">${escapeHtml(sample?.sample_id || '—')}</strong></div>
        <div><span class="k">Exam ID:</span> <strong class="mono exam-id">${escapeHtml(examination?.examination_id || '—')}</strong></div>
      </div>
      <div class="st-row"><span class="k">Subcenter:</span> <span class="v">${escapeHtml(sample?.subcenter_name || '—')}</span></div>
      <div class="st-row"><span class="k">Village:</span> <span class="v">${escapeHtml(sample?.village || '—')}</span></div>
      <div class="st-row"><span class="k">Source:</span> <span class="v">${escapeHtml(sample?.water_source_name || '—')}</span></div>
      <div class="st-foot">
        <span>Collection: <strong>${escapeHtml(formatDateDisplay(sample?.collection_date))}</strong></span>
        <span>${escapeHtml(sample?.water_source_code || '')}</span>
      </div>
    </div>`;
  }).join('');

  return `<!DOCTYPE html>
<html lang="mr">
<head>
  <meta charset="UTF-8">
  <title>Water Sample Examination Stickers (${list.length})</title>
  <style>
    @page { size: A4 portrait; margin: 10mm; }
    * { box-sizing: border-box; }
    body { font-family: 'Noto Sans Devanagari', 'Segoe UI', Arial, sans-serif; margin: 0; padding: 0; background: #fff; color: #0f172a; }
    .grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 8mm; padding: 3mm; }
    .sticker {
      border-radius: 5px;
      padding: 4mm 4.5mm;
      height: 52mm;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      page-break-inside: avoid;
      break-inside: avoid;
      background: #fff;
    }
    .sticker-bio { border: 2px solid #004d40; border-left: 7px solid #00695c; }
    .sticker-chem { border: 2px solid #92400e; border-left: 7px solid #d97706; }
    .st-top { display: flex; justify-content: space-between; align-items: center; gap: 4px; padding-bottom: 2px; border-bottom: 1px solid #cbd5e1; }
    .st-org { font-size: 8.5px; font-weight: 800; color: #334155; letter-spacing: 0.3px; }
    .st-badge { font-size: 8.5px; font-weight: 800; color: #fff; padding: 1.5px 6px; border-radius: 3px; white-space: nowrap; }
    .sticker-bio .st-badge { background: #00695c; }
    .sticker-chem .st-badge { background: #b45309; }
    .st-type { font-size: 9px; font-weight: 800; text-align: center; padding: 1.5px 0; letter-spacing: 0.4px; }
    .sticker-bio .st-type { color: #004d40; background: #f0fdfa; }
    .sticker-chem .st-type { color: #92400e; background: #fffbeb; }
    .st-ids { border: 1px dashed #64748b; padding: 2px 5px; font-size: 9.5px; display: flex; justify-content: space-between; gap: 4px; }
    .mono { font-family: ui-monospace, Menlo, Consolas, monospace; font-weight: 800; }
    .exam-id { font-size: 10.5px; }
    .sticker-bio .exam-id { color: #004d40; }
    .sticker-chem .exam-id { color: #92400e; }
    .st-row { font-size: 9.8px; line-height: 1.25; display: flex; gap: 4px; overflow: hidden; }
    .st-row .k, .st-ids .k { color: #475569; font-weight: 700; flex-shrink: 0; }
    .st-row .v { color: #0f172a; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .st-foot { border-top: 1px solid #cbd5e1; padding-top: 2px; display: flex; justify-content: space-between; font-size: 9px; color: #334155; }
  </style>
</head>
<body>
  <div class="grid">
    ${cardsHtml || '<p style="grid-column:1/-1;text-align:center;">No examination stickers selected.</p>'}
  </div>
</body>
</html>`;
}
