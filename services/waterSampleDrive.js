/**
 * Independent Google Apps Script Drive Client — Dual Water Testing Workflow
 * Routes private report uploads to separate Google Drive subfolders:
 *   Water Sample Reports/Bacteriological/{YYYY}/{MM}
 *   Water Sample Reports/Chemical/{YYYY}/{MM}
 *
 * Security guarantees:
 *   - No secrets/tokens exposed to frontend.
 *   - Never uses no-cors requests.
 *   - Enforces https://script.google.com/macros/s/<id>/exec allowlist.
 *   - Confidential reports stay PRIVATE in Google Drive.
 */

import {
  EXAMINATION_META,
  isValidExaminationId,
  isValidSampleId,
  normalizeExaminationType,
  validateWaterReportFile
} from './waterSampleWorkflow.js';

export const WATER_SAMPLE_DRIVE_FOLDER = 'Water Sample Reports';

export function isValidWaterSampleGasUrl(rawUrl) {
  const s = String(rawUrl || '').trim();
  if (!s) return false;
  try {
    const parsed = new URL(s);
    if (parsed.protocol !== 'https:') return false;
    if (parsed.hostname !== 'script.google.com') return false;
    return /^\/macros\/s\/[A-Za-z0-9_-]{10,}\/exec\/?$/.test(parsed.pathname);
  } catch {
    return false;
  }
}

export function getWaterSampleGasConfig() {
  const url = String(process.env.WATER_SAMPLE_GAS_URL || '').trim();
  const token = String(
    process.env.WATER_SAMPLE_GAS_TOKEN ||
    process.env.GOOGLE_APPS_SCRIPT_UPLOAD_TOKEN ||
    ''
  ).trim();
  const validUrl = isValidWaterSampleGasUrl(url);
  return {
    configured: Boolean(validUrl && token),
    urlConfigured: validUrl,
    tokenConfigured: Boolean(token),
    url: validUrl ? url : '',
    token,
    folderName: WATER_SAMPLE_DRIVE_FOLDER,
    subfolders: {
      Bacteriological: `${WATER_SAMPLE_DRIVE_FOLDER}/Bacteriological`,
      Chemical: `${WATER_SAMPLE_DRIVE_FOLDER}/Chemical`
    }
  };
}

function makeDriveError(message, code = 'DRIVE_ERROR', statusCode = 502) {
  const err = new Error(message);
  err.code = code;
  err.statusCode = statusCode;
  return err;
}

async function callWaterSampleGas(payload, options = {}) {
  const fetchImpl = options.fetchImpl || globalThis.fetch;
  const config = options.config || getWaterSampleGasConfig();

  if (!config.urlConfigured) {
    throw makeDriveError(
      'Water Sample Google Apps Script URL is not configured. Set WATER_SAMPLE_GAS_URL in server environment variables.',
      'GAS_NOT_CONFIGURED',
      503
    );
  }
  if (!config.tokenConfigured) {
    throw makeDriveError(
      'Water Sample Google Apps Script token is not configured. Set WATER_SAMPLE_GAS_TOKEN in server environment variables.',
      'GAS_TOKEN_MISSING',
      503
    );
  }

  let response;
  try {
    response = await fetchImpl(config.url, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      redirect: 'follow',
      body: JSON.stringify({
        ...payload,
        token: config.token
      })
    });
  } catch (networkErr) {
    throw makeDriveError(
      `Failed to contact Water Sample Apps Script Web App: ${networkErr.message}`,
      'GAS_NETWORK_ERROR',
      502
    );
  }

  const rawText = await response.text();
  let parsed;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    throw makeDriveError(
      'Apps Script returned a non-JSON response. Verify Web App deployment permissions ("Who has access: Anyone").',
      'GAS_INVALID_RESPONSE',
      502
    );
  }

  if (!response.ok || !parsed || parsed.success === false) {
    const code = parsed?.code || 'GAS_REQUEST_FAILED';
    const status = code === 'DUPLICATE_REPORT'
      ? 409
      : code === 'UNAUTHORIZED'
        ? 401
        : code === 'FILE_NOT_FOUND'
          ? 404
          : code === 'DELETE_DISABLED' || code === 'FORBIDDEN_FOLDER'
            ? 403
            : 400;
    throw makeDriveError(parsed?.error || 'Apps Script operation failed.', code, status);
  }

  return parsed;
}

export async function uploadWaterSampleReportToDrive({
  sampleId,
  examinationId,
  examinationType,
  fileName,
  fileBuffer,
  mimeTypeHint = '',
  actor = 'PHC Staff',
  replaceExisting = false
}, options = {}) {
  const cleanSampleId = String(sampleId || '').trim();
  const cleanExamId = String(examinationId || '').trim();
  const normalizedType = normalizeExaminationType(examinationType, cleanExamId);

  if (!isValidSampleId(cleanSampleId)) {
    throw makeDriveError('Invalid Sample ID format.', 'INVALID_SAMPLE_ID', 400);
  }
  if (!isValidExaminationId(cleanExamId)) {
    throw makeDriveError('Invalid Examination ID format.', 'INVALID_EXAMINATION_ID', 400);
  }
  if (!normalizedType) {
    throw makeDriveError('Examination type must be Bacteriological or Chemical.', 'INVALID_EXAMINATION_TYPE', 400);
  }

  const validation = validateWaterReportFile({
    fileName,
    buffer: fileBuffer,
    mimeTypeHint
  });
  if (!validation.valid) {
    throw makeDriveError(validation.error, validation.code, 400);
  }

  const result = await callWaterSampleGas({
    action: 'uploadWaterSampleReport',
    sampleId: cleanSampleId,
    examinationId: cleanExamId,
    examinationType: normalizedType,
    fileName: validation.fileName,
    ext: validation.ext,
    fileData: fileBuffer.toString('base64'),
    actor,
    replaceExisting: Boolean(replaceExisting)
  }, options);

  const defaultFolderPath = `${WATER_SAMPLE_DRIVE_FOLDER}/${EXAMINATION_META[normalizedType].folderName}`;

  return {
    driveFileId: String(result.driveFileId || ''),
    driveFolderId: String(result.driveFolderId || ''),
    folderPath: String(result.folderPath || defaultFolderPath),
    sampleId: cleanSampleId,
    examinationId: cleanExamId,
    examinationType: normalizedType,
    fileName: String(result.fileName || validation.fileName),
    savedFileName: String(result.savedFileName || validation.fileName),
    mimeType: String(result.mimeType || validation.mimeType),
    fileSizeBytes: Number(result.fileSizeBytes || validation.fileSizeBytes),
    fileSizeDisplay: String(result.fileSize || validation.fileSizeDisplay),
    uploadedAt: String(result.uploadedAt || new Date().toISOString()),
    uploadedBy: String(result.uploadedBy || actor),
    accessReference: `/api/water-samples/reports/${encodeURIComponent(result.driveFileId)}/view`,
    isPrivate: true
  };
}

export async function getWaterSampleReportFromDrive(driveFileId, options = {}) {
  const cleanId = String(driveFileId || '').trim();
  if (!cleanId) throw makeDriveError('driveFileId is required.', 'MISSING_FILE_ID', 400);
  const result = await callWaterSampleGas({ action: 'getWaterSampleReport', driveFileId: cleanId }, options);
  return result.report;
}

export async function downloadWaterSampleReportFromDrive(driveFileId, options = {}) {
  const cleanId = String(driveFileId || '').trim();
  if (!cleanId) throw makeDriveError('driveFileId is required.', 'MISSING_FILE_ID', 400);
  const result = await callWaterSampleGas({ action: 'downloadWaterSampleReport', driveFileId: cleanId }, options);
  const buffer = Buffer.from(String(result.base64Data || ''), 'base64');
  return { report: result.report, buffer };
}

export async function listWaterSampleReportsFromDrive({ sampleId = '', examinationId = '', examinationType = '' } = {}, options = {}) {
  const result = await callWaterSampleGas({
    action: 'listWaterSampleReports',
    sampleId: String(sampleId || '').trim(),
    examinationId: String(examinationId || '').trim(),
    examinationType: normalizeExaminationType(examinationType, examinationId)
  }, options);
  return {
    folderName: result.folderName || WATER_SAMPLE_DRIVE_FOLDER,
    reports: Array.isArray(result.reports) ? result.reports : []
  };
}

export async function deleteWaterSampleReportFromDrive(driveFileId, options = {}) {
  const cleanId = String(driveFileId || '').trim();
  if (!cleanId) throw makeDriveError('driveFileId is required.', 'MISSING_FILE_ID', 400);
  return callWaterSampleGas({ action: 'deleteWaterSampleReport', driveFileId: cleanId }, options);
}
