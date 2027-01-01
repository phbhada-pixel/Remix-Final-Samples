/**
 * Independent Express Router — Dual Water Sample Testing Workflow
 * Mounted ONLY at /api/water-samples. Zero edits to NVBDCP routes.
 */

import express from 'express';
import crypto from 'crypto';
import XLSX from 'xlsx';
import {
  EXAMINATION_STATUSES,
  EXAMINATION_TYPES,
  buildDualExaminationRecords,
  buildSingleExaminationRecord,
  buildExaminationLabFormHtml,
  buildExaminationStickersHtml,
  canTransitionStatus,
  computeDualDashboardMetrics,
  deriveOverallSampleStatus,
  escapeHtml,
  findDuplicateRegistration,
  generateUniqueSampleId,
  isValidExaminationId,
  isValidIsoDate,
  isValidSampleId,
  normalizeExaminationType,
  sanitizeActor,
  sanitizeText,
  validateWaterReportFile
} from './waterSampleWorkflow.js';
import {
  BIS_CHEMICAL_PARAMETERS,
  buildChemicalRegisterPrintHtml,
  buildChemicalReportHtml,
  evaluateChemicalReport,
  groupChemicalRegisterByBatchDate,
  normalizeChemicalReportInput,
  safeExcelCell
} from './waterSampleChemical.js';
import {
  WATER_SAMPLE_DRIVE_FOLDER,
  deleteWaterSampleReportFromDrive,
  downloadWaterSampleReportFromDrive,
  getWaterSampleGasConfig,
  getWaterSampleReportFromDrive,
  listWaterSampleReportsFromDrive,
  uploadWaterSampleReportToDrive
} from './waterSampleDrive.js';
import {
  appendActivityLog,
  checkWaterSampleMigrationStatus,
  deactivateActiveReportsForExamination,
  fetchReadOnlySubcenters,
  fetchReadOnlyWaterSources,
  getActiveReportByExaminationId,
  getChemicalResultByExamId,
  getExaminationById,
  getExaminationsByIds,
  getReportByDriveFileId,
  getWorkflowSampleById,
  insertExaminations,
  insertWorkflowReportMetadata,
  insertWorkflowSamples,
  listActivityLog,
  listChemicalResults,
  listExaminations,
  listWorkflowReports,
  listWorkflowSamples,
  markReportDeleted,
  updateExamination,
  updateWorkflowSample,
  upsertChemicalResult
} from './waterSampleSupabase.js';

function timingSafeCompare(a, b) {
  const bufA = Buffer.from(String(a || ''), 'utf8');
  const bufB = Buffer.from(String(b || ''), 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function getActor(req) {
  return sanitizeActor(req.body?.actor || req.body?.createdBy || req.headers['x-actor-name'], 'PHC Staff');
}

function sendError(res, err) {
  return res.status(Number(err?.statusCode) || 500).json({
    success: false,
    code: err?.code || 'SERVER_ERROR',
    error: err?.message || 'Unexpected error in Dual Water Sample Workflow.'
  });
}

function safeDownloadFilename(name, fallback = 'report.pdf') {
  return String(name || fallback).replace(/[^A-Za-z0-9._-]/g, '_').slice(0, 120) || fallback;
}

/**
 * Recomputes overall Sample Status from its two independent examinations
 * (Completed ONLY when BOTH BIO and CHEM reports are uploaded).
 */
async function syncOverallSampleStatus(sampleId, actor) {
  const exams = await listExaminations({ sampleId });
  const reports = await listWorkflowReports({ sampleId, activeOnly: true });
  const bioExam = exams.find((e) => e.examination_type === EXAMINATION_TYPES.BACTERIOLOGICAL) || null;
  const chemExam = exams.find((e) => e.examination_type === EXAMINATION_TYPES.CHEMICAL) || null;
  const hasBioReport = Boolean(bioExam && reports.some((r) => r.examination_id === bioExam.examination_id));
  const hasChemReport = Boolean(chemExam && reports.some((r) => r.examination_id === chemExam.examination_id));

  const nextStatus = deriveOverallSampleStatus(bioExam, chemExam, hasBioReport, hasChemReport);
  const patch = { status: nextStatus };
  if (nextStatus === 'Completed') {
    patch.completed_at = new Date().toISOString();
    patch.completed_by = actor;
  } else {
    patch.completed_at = null;
    patch.completed_by = '';
  }
  return updateWorkflowSample(sampleId, patch);
}

export function createWaterSampleRouter() {
  const router = express.Router();

  router.use((req, res, next) => {
    res.setHeader('Cache-Control', 'private, no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    next();
  });

  // 0. Health & Configuration Status (never leaks secrets)
  router.get('/status', async (req, res) => {
    try {
      const dbStatus = await checkWaterSampleMigrationStatus();
      const gasConfig = getWaterSampleGasConfig();
      res.json({
        success: true,
        module: 'NWBDCP Dual Water Testing Workflow (Independent)',
        examinationTypes: Object.values(EXAMINATION_TYPES),
        examinationStatuses: EXAMINATION_STATUSES,
        database: dbStatus,
        googleDrive: {
          configured: gasConfig.configured,
          urlConfigured: gasConfig.urlConfigured,
          tokenConfigured: gasConfig.tokenConfigured,
          folderName: WATER_SAMPLE_DRIVE_FOLDER,
          subfolders: gasConfig.subfolders,
          privateStorage: true
        },
        adminDeleteEnabled: Boolean(String(process.env.WATER_SAMPLE_ADMIN_TOKEN || '').trim())
      });
    } catch (err) {
      sendError(res, err);
    }
  });

  // 1. Read-Only Master Data
  router.get('/subcenters', async (req, res) => {
    try {
      res.json({ success: true, subcenters: await fetchReadOnlySubcenters() });
    } catch (err) {
      sendError(res, err);
    }
  });

  router.get('/water-sources', async (req, res) => {
    try {
      const subcenter = sanitizeText(req.query.subcenter, 120);
      res.json({ success: true, sources: await fetchReadOnlyWaterSources({ subcenter }) });
    } catch (err) {
      sendError(res, err);
    }
  });

  // 2. Independent Dual-Testing Dashboard (8 KPIs + Subcenter/Date filters)
  router.get('/dashboard', async (req, res) => {
    try {
      const filters = {
        subcenter: sanitizeText(req.query.subcenter, 120),
        fromDate: sanitizeText(req.query.fromDate, 10),
        toDate: sanitizeText(req.query.toDate, 10),
        status: sanitizeText(req.query.status, 40),
        search: sanitizeText(req.query.search, 120)
      };
      const [samples, examinations, reports] = await Promise.all([
        listWorkflowSamples(),
        listExaminations(),
        listWorkflowReports({ activeOnly: true })
      ]);
      res.json({ success: true, ...computeDualDashboardMetrics(samples, examinations, reports, filters) });
    } catch (err) {
      sendError(res, err);
    }
  });

  // 3. List Samples (enriched with BIO & CHEM examinations + reports)
  router.get('/samples', async (req, res) => {
    try {
      const [samples, examinations, reports] = await Promise.all([
        listWorkflowSamples(),
        listExaminations(),
        listWorkflowReports({ activeOnly: true })
      ]);
      const data = computeDualDashboardMetrics(samples, examinations, reports, {});
      res.json({ success: true, samples: data.samples, examinations });
    } catch (err) {
      sendError(res, err);
    }
  });

  // Single Sample details + both exams + reports + activity
  router.get('/samples/:sampleId', async (req, res) => {
    try {
      const sampleId = req.params.sampleId;
      if (!isValidSampleId(sampleId)) return res.status(400).json({ success: false, error: 'Invalid Sample ID.' });
      const sample = await getWorkflowSampleById(sampleId);
      if (!sample) return res.status(404).json({ success: false, error: 'Sample not found.' });
      const [examinations, reports, activity] = await Promise.all([
        listExaminations({ sampleId }),
        listWorkflowReports({ sampleId, activeOnly: true }),
        listActivityLog({ sampleId })
      ]);
      const reportByExam = new Map(reports.map((r) => [r.examination_id, r]));
      const enrichedExams = examinations.map((e) => ({ ...e, activeReport: reportByExam.get(e.examination_id) || null }));
      const bio = enrichedExams.find((e) => e.examination_type === EXAMINATION_TYPES.BACTERIOLOGICAL) || null;
      const chem = enrichedExams.find((e) => e.examination_type === EXAMINATION_TYPES.CHEMICAL) || null;
      res.json({
        success: true,
        sample: { ...sample, bacteriological: bio, chemical: chem, overallStatus: sample.status },
        examinations: enrichedExams,
        reports,
        activity
      });
    } catch (err) {
      sendError(res, err);
    }
  });

  // 4. Register Sample ONCE → Automatically creates WS-YYYY-NNN + BIO & CHEM exams
  router.post('/samples/register', async (req, res) => {
    try {
      const subcenterId = sanitizeText(req.body?.subcenterId, 120);
      const subcenterName = sanitizeText(req.body?.subcenterName, 160);
      const collectionDate = sanitizeText(req.body?.collectionDate, 10);
      const remarks = sanitizeText(req.body?.remarks, 400);
      const actor = getActor(req);
      const sources = Array.isArray(req.body?.sources) ? req.body.sources : [];

      if (!isValidIsoDate(collectionDate)) return res.status(400).json({ success: false, error: 'Valid collectionDate (YYYY-MM-DD) is required.' });
      if (sources.length === 0) return res.status(400).json({ success: false, error: 'Select at least one water source.' });
      const hasPerSourceSubcenter = sources.every((src) => sanitizeText(src?.subcenterId, 120) && sanitizeText(src?.subcenterName, 160));
      if ((!subcenterId || !subcenterName) && !hasPerSourceSubcenter) {
        return res.status(400).json({ success: false, error: 'Subcenter ID and name are required.' });
      }

      const rawRequestedType = sanitizeText(req.body?.examinationType, 40);
      const requestedExamType = rawRequestedType ? normalizeExaminationType(rawRequestedType) : '';
      if (rawRequestedType && !requestedExamType) {
        return res.status(400).json({ success: false, error: 'Invalid examinationType. Use Chemical or Bacteriological.' });
      }

      const existing = await listWorkflowSamples();
      const existingIds = new Set(existing.map((s) => s.sample_id));
      const duplicates = [];
      const toInsertSamples = [];
      const toInsertExams = [];
      const seenInBatch = new Set();

      for (const src of sources) {
        const sourceId = sanitizeText(src.waterSourceId || src.id, 120);
        const sourceName = sanitizeText(src.waterSourceName || src.sourceName, 200);
        const village = sanitizeText(src.village, 120);
        const rowSubcenterId = sanitizeText(src.subcenterId, 120) || subcenterId;
        const rowSubcenterName = sanitizeText(src.subcenterName, 160) || subcenterName;
        if (!sourceId || !sourceName || !rowSubcenterId || !rowSubcenterName || seenInBatch.has(sourceId)) continue;
        seenInBatch.add(sourceId);

        const dup = findDuplicateRegistration(existing, sourceId, collectionDate);
        if (dup) {
          duplicates.push({ waterSourceId: sourceId, waterSourceName: sourceName, existingSampleId: dup.sample_id, collectionDate });
          continue;
        }

        const sampleId = generateUniqueSampleId(collectionDate, existingIds, 1);
        toInsertSamples.push({
          sample_id: sampleId,
          subcenter_id: rowSubcenterId,
          subcenter_name: rowSubcenterName,
          village: village || rowSubcenterName,
          water_source_id: sourceId,
          water_source_code: sanitizeText(src.waterSourceCode || src.sourceCode, 80),
          water_source_name: sourceName,
          water_source_type: sanitizeText(src.waterSourceType || src.sourceType, 120),
          collection_date: collectionDate,
          status: 'Pending',
          remarks,
          created_by: actor
        });
        if (requestedExamType) {
          toInsertExams.push(buildSingleExaminationRecord(sampleId, requestedExamType, actor));
        } else {
          toInsertExams.push(...buildDualExaminationRecords(sampleId, actor));
        }
      }

      if (toInsertSamples.length === 0) {
        return res.status(409).json({
          success: false,
          code: 'DUPLICATE_REGISTRATION',
          error: 'All selected water sources are already registered for this collection date.',
          duplicates
        });
      }

      const insertedSamples = await insertWorkflowSamples(toInsertSamples);
      const insertedExams = await insertExaminations(toInsertExams);

      await Promise.all(insertedSamples.map((row) => {
        const childIds = insertedExams.filter((e) => e.sample_id === row.sample_id).map((e) => e.examination_id);
        return appendActivityLog({
          sampleId: row.sample_id,
          statusFrom: '',
          statusTo: 'Pending',
          action: 'DUAL_SAMPLE_REGISTERED',
          details: `Registered ${row.sample_id} for ${row.water_source_name} (${row.village}) with mandatory exams: ${childIds.join(', ')}.`,
          metadata: { examinationIds: childIds, waterSourceId: row.water_source_id },
          actor
        });
      }));

      return res.status(201).json({
        success: true,
        message: `Registered ${insertedSamples.length} sample(s) and automatically created ${insertedExams.length} independent examination records (BIO + CHEM).`,
        registered: insertedSamples,
        examinations: insertedExams,
        skippedDuplicates: duplicates
      });
    } catch (err) {
      sendError(res, err);
    }
  });

  // 5. Examinations List & Independent Actions
  router.get('/examinations', async (req, res) => {
    try {
      const sampleId = sanitizeText(req.query.sampleId, 64);
      const examinationType = normalizeExaminationType(req.query.type);
      const status = sanitizeText(req.query.status, 40);
      const [exams, reports] = await Promise.all([
        listExaminations({ sampleId, examinationType, status }),
        listWorkflowReports({ sampleId, examinationType, activeOnly: true })
      ]);
      const reportMap = new Map(reports.map((r) => [r.examination_id, r]));
      res.json({
        success: true,
        examinations: exams.map((e) => ({ ...e, activeReport: reportMap.get(e.examination_id) || null }))
      });
    } catch (err) {
      sendError(res, err);
    }
  });

  // Separate printable Stickers (single exam OR comma-separated OR sampleId+type)
  router.get('/examinations/stickers', async (req, res) => {
    try {
      let exams = [];
      const rawExamIds = String(req.query.examIds || '').split(',').map((x) => x.trim()).filter(isValidExaminationId);
      const sampleId = sanitizeText(req.query.sampleId, 64);
      const examType = normalizeExaminationType(req.query.type);

      if (rawExamIds.length > 0) {
        exams = await getExaminationsByIds(rawExamIds);
      } else if (sampleId && isValidSampleId(sampleId)) {
        exams = await listExaminations({ sampleId, examinationType: examType });
      }
      if (exams.length === 0) return res.status(404).send('<h3>No matching examination stickers found.</h3>');

      const allSamples = await listWorkflowSamples();
      const sampleMap = new Map(allSamples.map((s) => [s.sample_id, s]));
      const items = exams
        .map((examination) => ({ sample: sampleMap.get(examination.sample_id), examination }))
        .filter((pair) => pair.sample);

      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      return res.send(buildExaminationStickersHtml(items));
    } catch (err) {
      return res.status(err?.statusCode || 500).send(`<h3>${escapeHtml(err.message)}</h3>`);
    }
  });

  // Separate printable Test Request Form (BIO or CHEM)
  router.get('/examinations/:examId/lab-form', async (req, res) => {
    try {
      const examId = req.params.examId;
      if (!isValidExaminationId(examId)) return res.status(400).send('<h3>Invalid Examination ID.</h3>');
      const exam = await getExaminationById(examId);
      if (!exam) return res.status(404).send('<h3>Examination record not found.</h3>');
      const sample = await getWorkflowSampleById(exam.sample_id);
      if (!sample) return res.status(404).send('<h3>Parent sample not found.</h3>');

      const html = buildExaminationLabFormHtml(sample, exam, {
        labName: sanitizeText(req.query.labName, 160),
        preparedBy: sanitizeActor(req.query.preparedBy, exam.created_by)
      });
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      if (req.query.download === '1') {
        res.setHeader('Content-Disposition', `attachment; filename="request_${safeDownloadFilename(exam.examination_id)}.html"`);
      }
      return res.send(html);
    } catch (err) {
      return res.status(err?.statusCode || 500).send(`<h3>${escapeHtml(err.message)}</h3>`);
    }
  });

  // Independent Exam Status: Form Generated
  router.post('/examinations/:examId/form-generated', async (req, res) => {
    try {
      const examId = req.params.examId;
      if (!isValidExaminationId(examId)) return res.status(400).json({ success: false, error: 'Invalid Examination ID.' });
      const exam = await getExaminationById(examId);
      if (!exam) return res.status(404).json({ success: false, error: 'Examination not found.' });

      const actor = getActor(req);
      const nextStatus = canTransitionStatus(exam.status, 'Form Generated') ? 'Form Generated' : exam.status;
      const updated = await updateExamination(examId, {
        status: nextStatus,
        lab_name: sanitizeText(req.body?.labName || exam.lab_name, 160),
        form_generated_at: new Date().toISOString(),
        form_generated_by: actor
      });
      const sample = await syncOverallSampleStatus(exam.sample_id, actor);
      await appendActivityLog({
        sampleId: exam.sample_id,
        examinationId: examId,
        examinationType: exam.examination_type,
        statusFrom: exam.status,
        statusTo: nextStatus,
        action: 'EXAM_FORM_GENERATED',
        details: `${exam.examination_type} Test Request Form generated for ${examId}.`,
        actor
      });
      res.json({ success: true, examination: updated, sample });
    } catch (err) {
      sendError(res, err);
    }
  });

  // Independent Exam Status: Sticker Printed
  router.post('/examinations/:examId/sticker-printed', async (req, res) => {
    try {
      const examId = req.params.examId;
      if (!isValidExaminationId(examId)) return res.status(400).json({ success: false, error: 'Invalid Examination ID.' });
      const exam = await getExaminationById(examId);
      if (!exam) return res.status(404).json({ success: false, error: 'Examination not found.' });

      const actor = getActor(req);
      const nextStatus = canTransitionStatus(exam.status, 'Sticker Printed') ? 'Sticker Printed' : exam.status;
      const updated = await updateExamination(examId, {
        status: nextStatus,
        sticker_printed_at: new Date().toISOString(),
        sticker_printed_by: actor
      });
      const sample = await syncOverallSampleStatus(exam.sample_id, actor);
      await appendActivityLog({
        sampleId: exam.sample_id,
        examinationId: examId,
        examinationType: exam.examination_type,
        statusFrom: exam.status,
        statusTo: nextStatus,
        action: 'EXAM_STICKER_PRINTED',
        details: `${exam.examination_type} sticker printed for ${examId}.`,
        actor
      });
      res.json({ success: true, examination: updated, sample });
    } catch (err) {
      sendError(res, err);
    }
  });

  // Independent Exam Status: Sent to Laboratory
  router.post('/examinations/:examId/dispatch', async (req, res) => {
    try {
      const examId = req.params.examId;
      if (!isValidExaminationId(examId)) return res.status(400).json({ success: false, error: 'Invalid Examination ID.' });
      const exam = await getExaminationById(examId);
      if (!exam) return res.status(404).json({ success: false, error: 'Examination not found.' });
      if (!canTransitionStatus(exam.status, 'Sent to Laboratory')) {
        return res.status(409).json({
          success: false,
          code: 'INVALID_TRANSITION',
          error: `Cannot dispatch ${examId} currently in status '${exam.status}'.`
        });
      }
      const dispatchDate = sanitizeText(req.body?.dispatchDate, 10);
      if (!isValidIsoDate(dispatchDate)) return res.status(400).json({ success: false, error: 'Valid dispatchDate (YYYY-MM-DD) is required.' });
      const labName = sanitizeText(req.body?.labName || exam.lab_name || 'District Public Health Laboratory', 160);
      const actor = getActor(req);
      const updated = await updateExamination(examId, {
        status: 'Sent to Laboratory',
        dispatch_date: dispatchDate,
        lab_name: labName,
        dispatched_by: actor,
        dispatched_at: new Date().toISOString(),
        remarks: sanitizeText(req.body?.remarks || exam.remarks, 400)
      });
      const sample = await syncOverallSampleStatus(exam.sample_id, actor);
      await appendActivityLog({
        sampleId: exam.sample_id,
        examinationId: examId,
        examinationType: exam.examination_type,
        statusFrom: exam.status,
        statusTo: 'Sent to Laboratory',
        action: 'EXAM_DISPATCHED',
        details: `${exam.examination_type} (${examId}) dispatched to ${labName} on ${dispatchDate}.`,
        actor
      });
      res.json({ success: true, examination: updated, sample });
    } catch (err) {
      sendError(res, err);
    }
  });

  // Independent Exam Status: Report Received
  router.post('/examinations/:examId/mark-report-received', async (req, res) => {
    try {
      const examId = req.params.examId;
      if (!isValidExaminationId(examId)) return res.status(400).json({ success: false, error: 'Invalid Examination ID.' });
      const exam = await getExaminationById(examId);
      if (!exam) return res.status(404).json({ success: false, error: 'Examination not found.' });
      if (!canTransitionStatus(exam.status, 'Report Received')) {
        return res.status(409).json({
          success: false,
          code: 'INVALID_TRANSITION',
          error: `Examination ${examId} must be Sent to Laboratory before marking Report Received (current: '${exam.status}').`
        });
      }
      const actor = getActor(req);
      const updated = await updateExamination(examId, {
        status: 'Report Received',
        report_received_at: new Date().toISOString(),
        report_received_by: actor
      });
      const sample = await syncOverallSampleStatus(exam.sample_id, actor);
      await appendActivityLog({
        sampleId: exam.sample_id,
        examinationId: examId,
        examinationType: exam.examination_type,
        statusFrom: exam.status,
        statusTo: 'Report Received',
        action: 'EXAM_REPORT_RECEIVED',
        details: `${exam.examination_type} report received for ${examId}.`,
        actor
      });
      res.json({ success: true, examination: updated, sample });
    } catch (err) {
      sendError(res, err);
    }
  });

  // Independent Exam Status: Completed (requires active uploaded report for THIS exam)
  router.post('/examinations/:examId/complete', async (req, res) => {
    try {
      const examId = req.params.examId;
      if (!isValidExaminationId(examId)) return res.status(400).json({ success: false, error: 'Invalid Examination ID.' });
      const exam = await getExaminationById(examId);
      if (!exam) return res.status(404).json({ success: false, error: 'Examination not found.' });
      const activeReport = await getActiveReportByExaminationId(examId);
      if (!activeReport) {
        return res.status(409).json({
          success: false,
          code: 'REPORT_REQUIRED',
          error: `Upload the ${exam.examination_type} report for ${examId} before marking it Completed.`
        });
      }
      const actor = getActor(req);
      const updated = await updateExamination(examId, {
        status: 'Completed',
        completed_at: new Date().toISOString(),
        completed_by: actor
      });
      const sample = await syncOverallSampleStatus(exam.sample_id, actor);
      await appendActivityLog({
        sampleId: exam.sample_id,
        examinationId: examId,
        examinationType: exam.examination_type,
        statusFrom: exam.status,
        statusTo: 'Completed',
        action: 'EXAM_COMPLETED',
        details: `${exam.examination_type} examination (${examId}) completed. Overall sample status: ${sample.status}.`,
        actor
      });
      res.json({ success: true, examination: updated, sample, activeReport });
    } catch (err) {
      sendError(res, err);
    }
  });

  // 6. Separate Report Upload (BIO -> Bacteriological/, CHEM -> Chemical/)
  router.post('/reports/upload', async (req, res) => {
    try {
      const examinationId = sanitizeText(req.body?.examinationId, 80);
      const fileName = sanitizeText(req.body?.fileName, 160);
      const fileData = String(req.body?.fileData || '');
      const mimeTypeHint = sanitizeText(req.body?.mimeType, 80);
      const replaceExisting = Boolean(req.body?.replaceExisting);
      const replacementReason = sanitizeText(req.body?.replacementReason, 240);
      const actor = getActor(req);

      if (!isValidExaminationId(examinationId)) {
        return res.status(400).json({ success: false, code: 'INVALID_EXAMINATION_ID', error: 'Valid Examination ID (-BIO or -CHEM) is required.' });
      }
      if (!fileName || !fileData) {
        return res.status(400).json({ success: false, code: 'MISSING_FILE', error: 'Report file and name are required.' });
      }

      const exam = await getExaminationById(examinationId);
      if (!exam) {
        return res.status(404).json({ success: false, code: 'EXAMINATION_NOT_FOUND', error: `Examination '${examinationId}' not found.` });
      }

      const existingReport = await getActiveReportByExaminationId(examinationId);
      if (existingReport && !replaceExisting) {
        return res.status(409).json({
          success: false,
          code: 'DUPLICATE_REPORT',
          error: `An active ${exam.examination_type} report (${existingReport.file_name}) is already uploaded for ${examinationId}.`,
          existingReport
        });
      }

      const base64Clean = fileData.includes(';base64,') ? fileData.split(';base64,')[1] : fileData;
      const fileBuffer = Buffer.from(base64Clean, 'base64');
      const fileCheck = validateWaterReportFile({ fileName, buffer: fileBuffer, mimeTypeHint });
      if (!fileCheck.valid) {
        return res.status(400).json({ success: false, code: fileCheck.code, error: fileCheck.error });
      }

      const driveUploaded = await uploadWaterSampleReportToDrive({
        sampleId: exam.sample_id,
        examinationId: exam.examination_id,
        examinationType: exam.examination_type,
        fileName: fileCheck.fileName,
        fileBuffer,
        mimeTypeHint: fileCheck.mimeType,
        actor,
        replaceExisting
      });

      if (existingReport && replaceExisting) {
        await deactivateActiveReportsForExamination(examinationId, actor, replacementReason || 'Replaced with updated report');
      }

      const metadataRow = await insertWorkflowReportMetadata({
        sample_id: exam.sample_id,
        examination_id: exam.examination_id,
        examination_type: exam.examination_type,
        drive_file_id: driveUploaded.driveFileId,
        drive_folder_id: driveUploaded.driveFolderId,
        folder_path: driveUploaded.folderPath,
        file_name: driveUploaded.fileName,
        saved_file_name: driveUploaded.savedFileName,
        mime_type: driveUploaded.mimeType,
        file_size_bytes: driveUploaded.fileSizeBytes,
        file_size_display: driveUploaded.fileSizeDisplay,
        upload_date: driveUploaded.uploadedAt,
        uploaded_by: actor,
        access_reference: driveUploaded.accessReference,
        is_private: true,
        is_active: true,
        replacement_reason: replaceExisting ? (replacementReason || 'Replaced') : ''
      });

      const nowIso = new Date().toISOString();
      const nextExamStatus = exam.status === 'Completed' ? 'Completed' : 'Report Uploaded';
      const updatedExam = await updateExamination(examinationId, {
        status: nextExamStatus,
        report_received_at: exam.report_received_at || nowIso,
        report_received_by: exam.report_received_by || actor,
        report_uploaded_at: nowIso,
        report_uploaded_by: actor
      });

      // Overall Sample Completion ONLY when BOTH BIO and CHEM reports are uploaded
      const updatedSample = await syncOverallSampleStatus(exam.sample_id, actor);

      await appendActivityLog({
        sampleId: exam.sample_id,
        examinationId: exam.examination_id,
        examinationType: exam.examination_type,
        statusFrom: exam.status,
        statusTo: nextExamStatus,
        action: existingReport && replaceExisting ? 'EXAM_REPORT_REPLACED' : 'EXAM_REPORT_UPLOADED',
        details: `Uploaded ${exam.examination_type} report '${driveUploaded.fileName}' to ${driveUploaded.folderPath}. Overall sample status: ${updatedSample.status}.`,
        metadata: { driveFileId: driveUploaded.driveFileId, mimeType: driveUploaded.mimeType, fileSizeBytes: driveUploaded.fileSizeBytes },
        actor
      });

      return res.status(201).json({
        success: true,
        message: `${exam.examination_type} report uploaded privately. Overall sample status: ${updatedSample.status}.`,
        report: metadataRow,
        examination: updatedExam,
        sample: updatedSample
      });
    } catch (err) {
      sendError(res, err);
    }
  });

  // 7. Reports Listing, Private Preview & Download Proxy
  router.get('/reports', async (req, res) => {
    try {
      const sampleId = sanitizeText(req.query.sampleId, 64);
      const examinationId = sanitizeText(req.query.examinationId, 80);
      const examinationType = normalizeExaminationType(req.query.type);
      const reports = await listWorkflowReports({
        sampleId,
        examinationId,
        examinationType,
        activeOnly: req.query.includeInactive !== '1'
      });
      let driveReports = null;
      if (req.query.verifyDrive === '1') {
        driveReports = await listWaterSampleReportsFromDrive({ sampleId, examinationId, examinationType });
      }
      res.json({ success: true, reports, driveReports });
    } catch (err) {
      sendError(res, err);
    }
  });

  router.get('/reports/:driveFileId/details', async (req, res) => {
    try {
      const driveFileId = sanitizeText(req.params.driveFileId, 160);
      const metadata = await getReportByDriveFileId(driveFileId);
      if (!metadata) return res.status(404).json({ success: false, error: 'Report metadata not found.' });
      const driveStatus = req.query.verifyDrive === '1' ? await getWaterSampleReportFromDrive(driveFileId) : null;
      res.json({ success: true, report: metadata, driveStatus });
    } catch (err) {
      sendError(res, err);
    }
  });

  router.get('/reports/:driveFileId/view', async (req, res) => {
    try {
      const driveFileId = sanitizeText(req.params.driveFileId, 160);
      const metadata = await getReportByDriveFileId(driveFileId);
      if (!metadata || metadata.deleted_at) return res.status(404).json({ success: false, error: 'Report not found.' });
      const { buffer } = await downloadWaterSampleReportFromDrive(driveFileId);
      res.setHeader('Content-Type', metadata.mime_type || 'application/octet-stream');
      res.setHeader('Content-Disposition', `inline; filename="${safeDownloadFilename(metadata.file_name)}"`);
      res.setHeader('X-Content-Type-Options', 'nosniff');
      return res.send(buffer);
    } catch (err) {
      sendError(res, err);
    }
  });

  router.get('/reports/:driveFileId/download', async (req, res) => {
    try {
      const driveFileId = sanitizeText(req.params.driveFileId, 160);
      const metadata = await getReportByDriveFileId(driveFileId);
      if (!metadata || metadata.deleted_at) return res.status(404).json({ success: false, error: 'Report not found.' });
      const { buffer } = await downloadWaterSampleReportFromDrive(driveFileId);
      res.setHeader('Content-Type', metadata.mime_type || 'application/octet-stream');
      res.setHeader('Content-Disposition', `attachment; filename="${safeDownloadFilename(metadata.file_name)}"`);
      res.setHeader('X-Content-Type-Options', 'nosniff');
      return res.send(buffer);
    } catch (err) {
      sendError(res, err);
    }
  });

  router.delete('/reports/:driveFileId', async (req, res) => {
    try {
      const expectedAdmin = String(process.env.WATER_SAMPLE_ADMIN_TOKEN || '').trim();
      const providedAdmin = String(req.headers['x-water-sample-admin-token'] || '').trim();
      if (!expectedAdmin || !timingSafeCompare(providedAdmin, expectedAdmin)) {
        return res.status(403).json({
          success: false,
          code: 'ADMIN_AUTH_REQUIRED',
          error: 'Deleting a laboratory report requires valid server-side admin authorization.'
        });
      }
      const driveFileId = sanitizeText(req.params.driveFileId, 160);
      const metadata = await getReportByDriveFileId(driveFileId);
      if (!metadata) return res.status(404).json({ success: false, error: 'Report metadata not found.' });

      const actor = getActor(req);
      await deleteWaterSampleReportFromDrive(driveFileId);
      const updatedMeta = await markReportDeleted(driveFileId, actor);
      const updatedSample = await syncOverallSampleStatus(metadata.sample_id, actor);
      await appendActivityLog({
        sampleId: metadata.sample_id,
        examinationId: metadata.examination_id || '',
        examinationType: metadata.examination_type || '',
        statusFrom: '',
        statusTo: updatedSample.status,
        action: 'EXAM_REPORT_DELETED',
        details: `Deleted report '${metadata.file_name}'. Overall sample status recalculated to ${updatedSample.status}.`,
        actor
      });
      res.json({ success: true, report: updatedMeta, sample: updatedSample });
    } catch (err) {
      sendError(res, err);
    }
  });

  // --- Structured Chemical Examination Report (DPHL Latur / BIS 10500:2012) ---
  router.get('/chemical-parameters', (_req, res) => {
    res.json({ success: true, parameters: BIS_CHEMICAL_PARAMETERS });
  });

  // Pure stateless live preview & HTML renderer (works even before DB migration)
  router.post('/chemical-report/preview-evaluation', (req, res) => {
    try {
      const rawReport = req.body?.report || req.body || {};
      const normalized = normalizeChemicalReportInput(rawReport);
      const html = req.body?.includeHtml
        ? buildChemicalReportHtml(req.body?.sample || {}, req.body?.examination || {}, rawReport)
        : undefined;
      res.json({
        success: true,
        evaluation: normalized.evaluation,
        remarkCategory: normalized.remarkCategory,
        chemicalResult: normalized.chemicalResult,
        remarksText: normalized.remarksText,
        html
      });
    } catch (err) {
      sendError(res, err);
    }
  });

  router.get('/chemical-reports', async (_req, res) => {
    try {
      const reports = await listChemicalResults();
      res.json({ success: true, reports });
    } catch (err) {
      sendError(res, err);
    }
  });

  router.get('/examinations/:examId/chemical-report', async (req, res) => {
    try {
      const examId = req.params.examId;
      if (!isValidExaminationId(examId)) return res.status(400).json({ success: false, error: 'Invalid Examination ID.' });
      const exam = await getExaminationById(examId);
      if (!exam) return res.status(404).json({ success: false, error: 'Examination not found.' });
      if (exam.examination_type !== EXAMINATION_TYPES.CHEMICAL) {
        return res.status(400).json({ success: false, error: 'Chemical report entry applies only to Chemical (-CHEM) examinations.' });
      }
      const result = await getChemicalResultByExamId(examId);
      res.json({ success: true, examination: exam, chemicalReport: result });
    } catch (err) {
      sendError(res, err);
    }
  });

  router.post('/examinations/:examId/chemical-report', async (req, res) => {
    try {
      const examId = req.params.examId;
      if (!isValidExaminationId(examId)) return res.status(400).json({ success: false, error: 'Invalid Examination ID.' });
      const exam = await getExaminationById(examId);
      if (!exam) return res.status(404).json({ success: false, error: 'Examination not found.' });
      if (exam.examination_type !== EXAMINATION_TYPES.CHEMICAL) {
        return res.status(400).json({ success: false, error: 'Chemical report entry applies only to Chemical (-CHEM) examinations.' });
      }

      const norm = normalizeChemicalReportInput(req.body || {});
      const actor = getActor(req);

      const saved = await upsertChemicalResult({
        sample_id: exam.sample_id,
        examination_id: exam.examination_id,
        sample_label: norm.sampleLabel,
        lab_name: norm.labName,
        lab_phone: norm.labPhone,
        lab_email: norm.labEmail,
        lab_ref_no: norm.labRefNo,
        report_date: isValidIsoDate(norm.reportDate) ? norm.reportDate : null,
        date_of_receipt: isValidIsoDate(norm.dateOfReceipt) ? norm.dateOfReceipt : null,
        date_of_examination: norm.dateOfExamination,
        forwarded_to: norm.forwardedTo,
        letter_ref_no: norm.letterRefNo,
        letter_date: isValidIsoDate(norm.letterDate) ? norm.letterDate : null,
        fee_rs: norm.feeRs,
        receipt_no_date: norm.receiptNoDate,
        signatory_title: norm.signatoryTitle,
        physical_appearance: norm.values.physicalAppearance,
        odour: norm.values.odour,
        turbidity: norm.values.turbidity,
        ph: norm.values.ph,
        chlorides: norm.values.chlorides,
        nitrates: norm.values.nitrates,
        total_hardness: norm.values.totalHardness,
        alkalinity: norm.values.alkalinity,
        tds: norm.values.tds,
        iron: norm.values.iron,
        fluoride: norm.values.fluoride,
        other_tests: norm.values.otherTests,
        remark_category: norm.remarkCategory,
        chemical_result: norm.chemicalResult,
        parameters_above_desirable: norm.evaluation.parametersAboveDesirable,
        parameters_exceeding_permissible: norm.evaluation.parametersExceedingPermissible,
        remarks_text: norm.remarksText,
        recorded_by: actor
      });

      // Advance Chemical exam to Report Received if not yet Uploaded/Completed
      let updatedExam = exam;
      if (['Pending', 'Form Generated', 'Sticker Printed', 'Sent to Laboratory'].includes(exam.status)) {
        updatedExam = await updateExamination(examId, {
          status: 'Report Received',
          report_received_at: exam.report_received_at || new Date().toISOString(),
          report_received_by: exam.report_received_by || actor
        });
      }

      const updatedSample = await syncOverallSampleStatus(exam.sample_id, actor);
      await appendActivityLog({
        sampleId: exam.sample_id,
        examinationId: exam.examination_id,
        examinationType: EXAMINATION_TYPES.CHEMICAL,
        statusFrom: exam.status,
        statusTo: updatedExam.status,
        action: 'CHEMICAL_RESULT_RECORDED',
        details: `Recorded DPHL chemical report (${norm.labRefNo || 'No ref'}) — Category ${norm.remarkCategory}: ${norm.chemicalResult}.`,
        metadata: {
          remarkCategory: norm.remarkCategory,
          chemicalResult: norm.chemicalResult,
          aboveDesirable: norm.evaluation.parametersAboveDesirable,
          exceedingPermissible: norm.evaluation.parametersExceedingPermissible
        },
        actor
      });

      res.json({
        success: true,
        message: `Chemical examination report saved (${norm.chemicalResult}, Category ${norm.remarkCategory}).`,
        chemicalReport: saved,
        examination: updatedExam,
        sample: updatedSample
      });
    } catch (err) {
      sendError(res, err);
    }
  });

  router.get('/examinations/:examId/chemical-report/print', async (req, res) => {
    try {
      const examId = req.params.examId;
      if (!isValidExaminationId(examId)) return res.status(400).send('<h3>Invalid Examination ID.</h3>');
      const exam = await getExaminationById(examId);
      if (!exam) return res.status(404).send('<h3>Examination not found.</h3>');
      const sample = await getWorkflowSampleById(exam.sample_id);
      if (!sample) return res.status(404).send('<h3>Parent sample not found.</h3>');
      const saved = await getChemicalResultByExamId(examId);
      const reportPayload = saved ? {
        labName: saved.lab_name,
        labPhone: saved.lab_phone,
        labEmail: saved.lab_email,
        labRefNo: saved.lab_ref_no,
        reportDate: saved.report_date,
        dateOfReceipt: saved.date_of_receipt,
        dateOfExamination: saved.date_of_examination,
        forwardedTo: saved.forwarded_to,
        letterRefNo: saved.letter_ref_no,
        letterDate: saved.letter_date,
        feeRs: saved.fee_rs,
        receiptNoDate: saved.receipt_no_date,
        signatoryTitle: saved.signatory_title,
        sampleLabel: saved.sample_label,
        physicalAppearance: saved.physical_appearance,
        odour: saved.odour,
        turbidity: saved.turbidity,
        ph: saved.ph,
        chlorides: saved.chlorides,
        nitrates: saved.nitrates,
        totalHardness: saved.total_hardness,
        alkalinity: saved.alkalinity,
        tds: saved.tds,
        iron: saved.iron,
        fluoride: saved.fluoride,
        otherTests: saved.other_tests,
        remarkCategory: saved.remark_category,
        remarksText: saved.remarks_text
      } : {};
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      return res.send(buildChemicalReportHtml(sample, exam, reportPayload));
    } catch (err) {
      return res.status(err?.statusCode || 500).send(`<h3>${escapeHtml(err.message)}</h3>`);
    }
  });

  // Government-format Chemical Register (JSON, Printable A4 Landscape HTML, Downloadable XLSX)
  async function loadFilteredChemicalRegister(query) {
    const filters = {
      subcenter: sanitizeText(query.subcenter, 120),
      fromDate: sanitizeText(query.fromDate, 10),
      toDate: sanitizeText(query.toDate, 10),
      category: sanitizeText(query.category, 20),
      search: sanitizeText(query.search, 120)
    };
    let chemicalResultsMigrationPending = false;
    const [samples, examinations, reports, chemicalResults] = await Promise.all([
      listWorkflowSamples(),
      listExaminations(),
      listWorkflowReports({ activeOnly: true }),
      listChemicalResults().catch((err) => {
        if (err?.code === 'MIGRATION_REQUIRED') {
          chemicalResultsMigrationPending = true;
          return [];
        }
        throw err;
      })
    ]);
    return {
      filters,
      chemicalResultsMigrationPending,
      data: groupChemicalRegisterByBatchDate(samples, examinations, reports, chemicalResults, filters)
    };
  }

  router.get('/chemical-register', async (req, res) => {
    try {
      const { data, chemicalResultsMigrationPending } = await loadFilteredChemicalRegister(req.query || {});
      res.json({ success: true, chemicalResultsMigrationPending, ...data });
    } catch (err) {
      sendError(res, err);
    }
  });

  router.get('/chemical-register/print', async (req, res) => {
    try {
      const { filters, data } = await loadFilteredChemicalRegister(req.query || {});
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      return res.send(buildChemicalRegisterPrintHtml(data, filters));
    } catch (err) {
      if (err?.code === 'MIGRATION_REQUIRED') {
        const filters = {
          subcenter: sanitizeText(req.query?.subcenter, 120),
          fromDate: sanitizeText(req.query?.fromDate, 10),
          toDate: sanitizeText(req.query?.toDate, 10),
          category: sanitizeText(req.query?.category, 20),
          search: sanitizeText(req.query?.search, 120)
        };
        const html = buildChemicalRegisterPrintHtml({ batches: [], summary: {} }, filters).replace(
          'निवडलेल्या फिल्टरनुसार कोणतीही रासायनिक नमुना नोंद उपलब्ध नाही.',
          'कोरा शासकीय नोंदवही नमुना (डेटाबेस सेटअप प्रलंबित) — Supabase migrations (0003–0005) लागू केल्यानंतर सर्व रासायनिक नमुने येथे आपोआप दिसतील.'
        );
        res.setHeader('Content-Type', 'text/html; charset=utf-8');
        return res.send(html);
      }
      return res.status(err?.statusCode || 500).send(`<h3>${escapeHtml(err.message)}</h3>`);
    }
  });

  function buildChemicalRegisterWorkbookBuffer(data, baseOrigin, pendingMigration = false) {
    const wb = XLSX.utils.book_new();
    const sheetRows = [];
    sheetRows.push(['महाराष्ट्र शासन • सार्वजनिक आरोग्य विभाग — प्राथमिक आरोग्य केंद्र, भादा, ता. औसा, जि. लातूर']);
    sheetRows.push(['रासायनिक पाणी नमुना पाठवणी व तपासणी नोंदवही (BIS 10500 : 2012)']);
    sheetRows.push(pendingMigration ? ['टीप: कोरा शासकीय नोंदवही नमुना — Supabase migrations (0003–0005) लागू केल्यानंतर सर्व नमुने आपोआप येतील.'] : []);
    sheetRows.push([
      'बॅच क्र.',
      'पाठवणी दिनांक',
      'अ.क्र.',
      'नमुना ID',
      'रासायनिक ID (-CHEM)',
      'उपकेंद्र',
      'गाव',
      'जलस्त्रोत नाव',
      'स्त्रोत प्रकार',
      'संकलन दिनांक',
      'प्रयोगशाळा',
      'अहवाल संदर्भ क्र.',
      'अहवाल दिनांक',
      'दिसणे (Appearance)',
      'वास (Odour)',
      'गढूळपणा (NTU)',
      'pH',
      'क्लोराईड (Cl)',
      'नायट्रेट (NO3)',
      'एकूण जडत्व (Hardness)',
      'अल्कता (Alkalinity)',
      'TDS',
      'लोह (Fe)',
      'फ्लोराईड (F)',
      'श्रेणी / निष्कर्ष',
      'शेरा',
      'अपलोड अहवाल फाईल',
      'अहवाल लिंक (Private Proxy)'
    ]);

    const linkRowIndexes = [];
    (data?.batches || []).forEach((b) => {
      b.rows.forEach((r) => {
        const reportUrl = r.reportViewPath ? `${baseOrigin}${r.reportViewPath}` : '';
        const rowIdx = sheetRows.length;
        if (reportUrl) linkRowIndexes.push({ rowIdx, url: reportUrl, label: r.reportFileName || 'View Report' });
        sheetRows.push([
          safeExcelCell(b.batchCode),
          safeExcelCell(b.batchDateDisplay),
          r.srNo,
          safeExcelCell(r.sampleId),
          safeExcelCell(r.examinationId),
          safeExcelCell(r.subcenterName),
          safeExcelCell(r.village),
          safeExcelCell(r.waterSourceName),
          safeExcelCell(r.waterSourceType),
          safeExcelCell(r.collectionDate),
          safeExcelCell(r.labName),
          safeExcelCell(r.labRefNo),
          safeExcelCell(r.reportDate),
          safeExcelCell(r.physicalAppearance),
          safeExcelCell(r.odour),
          safeExcelCell(r.turbidity),
          safeExcelCell(r.ph),
          safeExcelCell(r.chlorides),
          safeExcelCell(r.nitrates),
          safeExcelCell(r.totalHardness),
          safeExcelCell(r.alkalinity),
          safeExcelCell(r.tds),
          safeExcelCell(r.iron),
          safeExcelCell(r.fluoride),
          safeExcelCell(r.categoryLabel),
          safeExcelCell(r.remarksText),
          safeExcelCell(r.reportFileName),
          safeExcelCell(reportUrl)
        ]);
      });
    });

    const ws = XLSX.utils.aoa_to_sheet(sheetRows);
    ws['!cols'] = [
      { wch: 15 }, { wch: 15 }, { wch: 6 }, { wch: 14 }, { wch: 19 },
      { wch: 14 }, { wch: 14 }, { wch: 24 }, { wch: 16 }, { wch: 12 },
      { wch: 30 }, { wch: 20 }, { wch: 12 }, { wch: 12 }, { wch: 12 },
      { wch: 11 }, { wch: 8 }, { wch: 11 }, { wch: 11 }, { wch: 12 },
      { wch: 12 }, { wch: 9 }, { wch: 9 }, { wch: 10 }, { wch: 28 },
      { wch: 28 }, { wch: 22 }, { wch: 36 }
    ];
    ws['!merges'] = [
      { s: { r: 0, c: 0 }, e: { r: 0, c: 27 } },
      { s: { r: 1, c: 0 }, e: { r: 1, c: 27 } },
      ...(pendingMigration ? [{ s: { r: 2, c: 0 }, e: { r: 2, c: 27 } }] : [])
    ];
    linkRowIndexes.forEach(({ rowIdx, url }) => {
      const cellRef = XLSX.utils.encode_cell({ r: rowIdx, c: 27 });
      if (ws[cellRef] && /^https?:\/\//i.test(url)) {
        ws[cellRef].l = { Target: url, Tooltip: 'Open private laboratory report' };
      }
    });
    XLSX.utils.book_append_sheet(wb, ws, 'Chemical_Register');
    return XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
  }

  router.get('/chemical-register.xlsx', async (req, res) => {
    const baseOrigin = `${req.protocol}://${req.get('host')}`;
    try {
      const { data } = await loadFilteredChemicalRegister(req.query || {});
      const buf = buildChemicalRegisterWorkbookBuffer(data, baseOrigin, false);
      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      res.setHeader('Content-Disposition', 'attachment; filename="Chemical_Water_Register_PHC_Bhada.xlsx"');
      return res.send(buf);
    } catch (err) {
      if (err?.code === 'MIGRATION_REQUIRED') {
        const buf = buildChemicalRegisterWorkbookBuffer({ batches: [] }, baseOrigin, true);
        res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
        res.setHeader('Content-Disposition', 'attachment; filename="Chemical_Water_Register_PHC_Bhada_Template.xlsx"');
        return res.send(buf);
      }
      return sendError(res, err);
    }
  });

  // Activity Log
  router.get('/activity-log', async (req, res) => {
    try {
      const logs = await listActivityLog({
        sampleId: sanitizeText(req.query.sampleId, 64),
        examinationId: sanitizeText(req.query.examinationId, 80),
        limit: req.query.limit
      });
      res.json({ success: true, logs });
    } catch (err) {
      sendError(res, err);
    }
  });

  return router;
}
