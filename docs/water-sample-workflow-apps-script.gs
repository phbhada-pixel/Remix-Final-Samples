/**
 * PHC Bhada — INDEPENDENT Water Sample Management Workflow
 * Google Apps Script Web App (Private Google Drive Report Storage)
 *
 * CRITICAL ISOLATION:
 *   - Do NOT overwrite the existing NVBDCP/Dengue Apps Script deployment.
 *   - Deploy this as a SEPARATE Web App project (or add these functions cleanly
 *     into a dedicated script) using a SEPARATE Google Drive folder:
 *       PHC_Bhada_Water_Sample_Reports/{YYYY}/{MM}
 *   - Confidential laboratory reports are kept PRIVATE in Google Drive
 *     (NO ANYONE_WITH_LINK sharing is applied).
 *
 * ONE-TIME SETUP (inside nhpbhada@gmail.com Google account):
 *   1. Open https://script.google.com while signed in as nhpbhada@gmail.com.
 *   2. Click "New project", name it "PHC Bhada Water Sample Reports API".
 *   3. Paste this ENTIRE file into Code.gs and Save.
 *   4. Go to Project Settings -> Script Properties -> Add:
 *        - WATER_SAMPLE_UPLOAD_TOKEN : <strong random secret — REQUIRED>
 *        - WATER_SAMPLE_FOLDER_NAME  : PHC_Bhada_Water_Sample_Reports (optional)
 *        - WATER_SAMPLE_ALLOW_DELETE : false (set to "true" only to enable delete)
 *   5. Click Deploy -> New deployment -> Web app:
 *        - Execute as: Me (nhpbhada@gmail.com)
 *        - Who has access: Anyone (requests are strictly authenticated by token)
 *   6. Copy the Web App URL (https://script.google.com/macros/s/.../exec) and set:
 *        - WATER_SAMPLE_GAS_URL=<copied url>
 *        - WATER_SAMPLE_GAS_TOKEN=<same secret as WATER_SAMPLE_UPLOAD_TOKEN>
 *      in your server environment variables / secrets (NEVER in frontend JS).
 */

var WS_ALLOWED_EXTENSIONS = {
  pdf: 'application/pdf',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png'
};

var WS_MAX_FILE_BYTES = 15 * 1024 * 1024; // 15 MB
var WS_RATE_LIMIT_PER_MINUTE = 30;
var WS_RATE_LIMIT_PER_DAY = 300;
var WS_DEFAULT_ROOT_FOLDER = 'Water Sample Reports';
var WS_EXAM_SUBFOLDERS = {
  bacteriological: 'Bacteriological',
  bio: 'Bacteriological',
  chemical: 'Chemical',
  chem: 'Chemical'
};

function wsNormalizeExamFolder(rawType, examinationId) {
  var key = String(rawType || '').trim().toLowerCase();
  if (WS_EXAM_SUBFOLDERS[key]) return WS_EXAM_SUBFOLDERS[key];
  var eid = String(examinationId || '').trim().toUpperCase();
  if (eid.slice(-4) === '-BIO') return 'Bacteriological';
  if (eid.slice(-5) === '-CHEM') return 'Chemical';
  return '';
}

function wsJsonResponse(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function wsGetEffectiveEmail() {
  try {
    return String(Session.getEffectiveUser().getEmail() || '').trim().toLowerCase() || 'nhpbhada@gmail.com';
  } catch (err) {
    return 'nhpbhada@gmail.com';
  }
}

function wsGetRootFolderName() {
  var props = PropertiesService.getScriptProperties();
  var custom = String(props.getProperty('WATER_SAMPLE_FOLDER_NAME') || '').trim();
  // Guard against accidentally pointing at NVBDCP/Dengue folders
  if (!custom || /nvbdcp|dengue/i.test(custom)) {
    return WS_DEFAULT_ROOT_FOLDER;
  }
  return custom;
}

function wsTimingSafeEqual(a, b) {
  var sa = String(a || '');
  var sb = String(b || '');
  var maxLen = Math.max(sa.length, sb.length);
  var diff = sa.length ^ sb.length;
  for (var i = 0; i < maxLen; i++) {
    var ca = i < sa.length ? sa.charCodeAt(i) : 0;
    var cb = i < sb.length ? sb.charCodeAt(i) : 0;
    diff |= (ca ^ cb);
  }
  return diff === 0;
}

function wsVerifyToken(providedToken) {
  var props = PropertiesService.getScriptProperties();
  var expected = String(
    props.getProperty('WATER_SAMPLE_UPLOAD_TOKEN') ||
    props.getProperty('UPLOAD_TOKEN') ||
    ''
  ).trim();
  if (!expected) {
    return {
      ok: false,
      error: 'WATER_SAMPLE_UPLOAD_TOKEN Script Property is not configured. Refusing unauthenticated access.'
    };
  }
  if (!wsTimingSafeEqual(String(providedToken || '').trim(), expected)) {
    return { ok: false, error: 'Unauthorized request token.' };
  }
  return { ok: true };
}

function wsCheckRateLimit(bucket) {
  try {
    var cache = CacheService.getScriptCache();
    var now = new Date();
    var prefix = 'wsw_' + String(bucket || 'op') + '_';
    var minKey = prefix + 'm_' + now.getUTCFullYear() + now.getUTCMonth() + now.getUTCDate() + '_' + now.getUTCHours() + '_' + now.getUTCMinutes();
    var dayKey = prefix + 'd_' + now.getUTCFullYear() + now.getUTCMonth() + now.getUTCDate();

    var minCount = parseInt(cache.get(minKey) || '0', 10) || 0;
    if (minCount >= WS_RATE_LIMIT_PER_MINUTE) {
      return { ok: false, error: 'Rate limit exceeded (per minute). Please retry shortly.' };
    }
    var dayCount = parseInt(cache.get(dayKey) || '0', 10) || 0;
    if (dayCount >= WS_RATE_LIMIT_PER_DAY) {
      return { ok: false, error: 'Daily request limit reached.' };
    }
    cache.put(minKey, String(minCount + 1), 120);
    cache.put(dayKey, String(dayCount + 1), 21600);
    return { ok: true };
  } catch (err) {
    return { ok: true };
  }
}

function wsUnsignedByte(b) {
  return b < 0 ? b + 256 : b;
}

function wsIsValidFileSignature(bytes, ext) {
  if (!bytes || bytes.length < 4) return false;
  var b0 = wsUnsignedByte(bytes[0]);
  var b1 = wsUnsignedByte(bytes[1]);
  var b2 = wsUnsignedByte(bytes[2]);
  var b3 = wsUnsignedByte(bytes[3]);
  if (ext === 'pdf') return b0 === 0x25 && b1 === 0x50 && b2 === 0x44 && b3 === 0x46;
  if (ext === 'jpg' || ext === 'jpeg') return b0 === 0xFF && b1 === 0xD8 && b2 === 0xFF;
  if (ext === 'png') return b0 === 0x89 && b1 === 0x50 && b2 === 0x4E && b3 === 0x47;
  return false;
}

function wsGetOrCreateFolder(name, parentFolder) {
  var iterator = parentFolder
    ? parentFolder.getFoldersByName(name)
    : DriveApp.getFoldersByName(name);
  if (iterator.hasNext()) {
    return iterator.next();
  }
  return parentFolder
    ? parentFolder.createFolder(name)
    : DriveApp.createFolder(name);
}

function wsIsValidSampleId(sampleId) {
  return /^[A-Za-z0-9_-]{6,64}$/.test(String(sampleId || '').trim());
}

function wsFormatBytes(bytes) {
  var n = Number(bytes) || 0;
  if (n >= 1024 * 1024) return (n / (1024 * 1024)).toFixed(2) + ' MB';
  return (n / 1024).toFixed(1) + ' KB';
}

function wsVerifyFileInsideRoot(file, rootFolderName) {
  var visited = {};
  var queue = [];
  var parents = file.getParents();
  while (parents.hasNext()) {
    queue.push(parents.next());
  }
  var depth = 0;
  while (queue.length > 0 && depth < 10) {
    depth++;
    var nextQueue = [];
    for (var i = 0; i < queue.length; i++) {
      var f = queue[i];
      var fid = f.getId();
      if (visited[fid]) continue;
      visited[fid] = true;
      if (f.getName() === rootFolderName) {
        return true;
      }
      var gp = f.getParents();
      while (gp.hasNext()) {
        nextQueue.push(gp.next());
      }
    }
    queue = nextQueue;
  }
  return false;
}

function wsSerializeFile(file, sampleIdOverride, folderPathOverride) {
  var desc = String(file.getDescription() || '');
  var matchSample = desc.match(/SAMPLE_ID:([A-Za-z0-9_-]+)/);
  var matchExam = desc.match(/EXAM_ID:([A-Za-z0-9_-]+)/);
  var matchType = desc.match(/EXAM_TYPE:([A-Za-z]+)/);
  var matchOrig = desc.match(/ORIGINAL_NAME:([^\n|]+)/);
  var parents = file.getParents();
  var parentFolderId = parents.hasNext() ? parents.next().getId() : '';
  var sizeBytes = file.getSize();
  return {
    driveFileId: file.getId(),
    driveFolderId: parentFolderId,
    folderPath: folderPathOverride || wsGetRootFolderName(),
    sampleId: sampleIdOverride || (matchSample ? matchSample[1] : ''),
    examinationId: matchExam ? matchExam[1] : '',
    examinationType: matchType ? matchType[1] : '',
    fileName: matchOrig ? matchOrig[1].trim() : file.getName(),
    savedFileName: file.getName(),
    mimeType: file.getMimeType(),
    fileSizeBytes: sizeBytes,
    fileSize: wsFormatBytes(sizeBytes),
    uploadedAt: file.getDateCreated().toISOString(),
    updatedAt: file.getLastUpdated().toISOString(),
    uploadedBy: wsGetEffectiveEmail(),
    isPrivate: true
  };
}

/**
 * 1. uploadWaterSampleReport(body)
 * Validates Sample ID, file type (PDF/JPG/JPEG/PNG), magic bytes, size (<=15 MB),
 * checks for duplicate existing file for the same Sample ID, and stores PRIVATELY.
 */
function uploadWaterSampleReport(body) {
  var sampleId = String(body.sampleId || '').trim();
  if (!wsIsValidSampleId(sampleId)) {
    return { success: false, code: 'INVALID_SAMPLE_ID', error: 'Invalid or missing Sample ID.' };
  }

  var fileName = String(body.fileName || '').trim();
  var extMatch = fileName.match(/\.([a-zA-Z0-9]+)$/);
  var ext = extMatch ? extMatch[1].toLowerCase() : String(body.ext || '').toLowerCase();
  if (!WS_ALLOWED_EXTENSIONS[ext]) {
    return {
      success: false,
      code: 'INVALID_FILE_TYPE',
      error: 'Invalid file type (.' + ext + '). Allowed formats: PDF, JPG, JPEG, PNG.'
    };
  }

  var rawFileData = String(body.fileData || '');
  var base64Data = rawFileData.indexOf(';base64,') >= 0
    ? rawFileData.split(';base64,')[1]
    : rawFileData;
  if (!base64Data) {
    return { success: false, code: 'MISSING_FILE_DATA', error: 'Missing base64 fileData.' };
  }

  var decodedBytes = Utilities.base64Decode(base64Data);
  if (!decodedBytes || decodedBytes.length === 0) {
    return { success: false, code: 'EMPTY_FILE', error: 'Decoded file is empty.' };
  }
  if (decodedBytes.length > WS_MAX_FILE_BYTES) {
    return { success: false, code: 'FILE_TOO_LARGE', error: 'File exceeds 15 MB limit.' };
  }
  if (!wsIsValidFileSignature(decodedBytes, ext)) {
    return {
      success: false,
      code: 'INVALID_SIGNATURE',
      error: 'File content signature does not match .' + ext + ' format.'
    };
  }

  var rootFolderName = wsGetRootFolderName();
  var rootFolder = wsGetOrCreateFolder(rootFolderName, null);

  var examinationId = String(body.examinationId || '').trim();
  var examFolder = wsNormalizeExamFolder(body.examinationType, examinationId);
  if (!examFolder) {
    return {
      success: false,
      code: 'INVALID_EXAMINATION_TYPE',
      error: 'examinationType must be Bacteriological or Chemical.'
    };
  }
  if (examinationId && !wsIsValidSampleId(examinationId)) {
    return {
      success: false,
      code: 'INVALID_EXAMINATION_ID',
      error: 'Invalid examinationId format.'
    };
  }

  // Prevent accidental duplicate uploads for the same Examination ID (or Sample ID)
  var replaceExisting = Boolean(body.replaceExisting);
  if (!replaceExisting) {
    var existing = listWaterSampleReports({
      sampleId: examinationId ? '' : sampleId,
      examinationId: examinationId,
      examinationType: examFolder
    });
    if (existing.success && existing.reports && existing.reports.length > 0) {
      return {
        success: false,
        code: 'DUPLICATE_REPORT',
        error: 'A report already exists in Drive for ' + (examinationId || sampleId) + '.',
        existingReport: existing.reports[0]
      };
    }
  }

  var now = new Date();
  var yearFolder = String(now.getFullYear());
  var monthFolder = ('0' + (now.getMonth() + 1)).slice(-2);
  var examDir = wsGetOrCreateFolder(examFolder, rootFolder);
  var yearDir = wsGetOrCreateFolder(yearFolder, examDir);
  var monthDir = wsGetOrCreateFolder(monthFolder, yearDir);
  var folderPath = rootFolderName + '/' + examFolder + '/' + yearFolder + '/' + monthFolder;

  var safeOrigName = fileName.replace(/[|\r\n]/g, '_').slice(0, 120);
  var idStem = examinationId || sampleId;
  var savedFileName = idStem + '_' + now.getTime() + '.' + ext;
  var mimeType = WS_ALLOWED_EXTENSIONS[ext];
  var blob = Utilities.newBlob(decodedBytes, mimeType, savedFileName);

  var file = monthDir.createFile(blob);
  file.setDescription(
    'PHC Bhada Water Sample Report | SAMPLE_ID:' + sampleId +
    (examinationId ? ' | EXAM_ID:' + examinationId : '') +
    ' | EXAM_TYPE:' + examFolder +
    ' | ORIGINAL_NAME:' + safeOrigName +
    ' | UPLOADED_BY:' + String(body.actor || wsGetEffectiveEmail()).replace(/[|\r\n]/g, '_')
  );

  // KEEP STRICTLY PRIVATE — do NOT call ANYONE_WITH_LINK sharing!
  try {
    file.setSharing(DriveApp.Access.PRIVATE, DriveApp.Permission.NONE);
  } catch (shareErr) {
    // Default Drive files created by owner are already private
  }

  return {
    success: true,
    driveFileId: file.getId(),
    driveFolderId: monthDir.getId(),
    folderPath: folderPath,
    sampleId: sampleId,
    examinationId: examinationId,
    examinationType: examFolder,
    fileName: safeOrigName,
    savedFileName: savedFileName,
    mimeType: mimeType,
    fileSizeBytes: decodedBytes.length,
    fileSize: wsFormatBytes(decodedBytes.length),
    uploadedAt: now.toISOString(),
    uploadedBy: String(body.actor || wsGetEffectiveEmail()),
    isPrivate: true
  };
}

/**
 * 2. getWaterSampleReport(body)
 * Returns private metadata for a single Google Drive File ID within the Water Sample folder.
 */
function getWaterSampleReport(body) {
  var driveFileId = String(body.driveFileId || '').trim();
  if (!driveFileId) {
    return { success: false, code: 'MISSING_FILE_ID', error: 'driveFileId is required.' };
  }
  var rootFolderName = wsGetRootFolderName();
  var file = DriveApp.getFileById(driveFileId);
  if (file.isTrashed()) {
    return { success: false, code: 'FILE_NOT_FOUND', error: 'Report file is trashed or unavailable.' };
  }
  if (!wsVerifyFileInsideRoot(file, rootFolderName)) {
    return { success: false, code: 'FORBIDDEN_FOLDER', error: 'File is outside the designated Water Sample Reports folder.' };
  }
  return {
    success: true,
    report: wsSerializeFile(file)
  };
}

/**
 * 3. downloadWaterSampleReport(body)
 * Returns base64 payload + MIME metadata ONLY to the authenticated backend proxy
 * so confidential files are NEVER exposed publicly via Google Drive links.
 */
function downloadWaterSampleReport(body) {
  var driveFileId = String(body.driveFileId || '').trim();
  if (!driveFileId) {
    return { success: false, code: 'MISSING_FILE_ID', error: 'driveFileId is required.' };
  }
  var rootFolderName = wsGetRootFolderName();
  var file = DriveApp.getFileById(driveFileId);
  if (file.isTrashed()) {
    return { success: false, code: 'FILE_NOT_FOUND', error: 'Report file is trashed or unavailable.' };
  }
  if (!wsVerifyFileInsideRoot(file, rootFolderName)) {
    return { success: false, code: 'FORBIDDEN_FOLDER', error: 'File is outside the designated Water Sample Reports folder.' };
  }
  var blob = file.getBlob();
  var meta = wsSerializeFile(file);
  return {
    success: true,
    report: meta,
    base64Data: Utilities.base64Encode(blob.getBytes())
  };
}

/**
 * 4. listWaterSampleReports(body)
 * Lists non-trashed files inside PHC_Bhada_Water_Sample_Reports (optionally filtered by sampleId).
 */
function listWaterSampleReports(body) {
  var filterSampleId = String((body && body.sampleId) || '').trim();
  var filterExamId = String((body && body.examinationId) || '').trim();
  var filterExamType = wsNormalizeExamFolder(body && body.examinationType, filterExamId);
  var rootFolderName = wsGetRootFolderName();
  var rootIter = DriveApp.getFoldersByName(rootFolderName);
  if (!rootIter.hasNext()) {
    return { success: true, folderName: rootFolderName, reports: [] };
  }
  var rootFolder = rootIter.next();
  var startFolder = rootFolder;
  var startPath = rootFolderName;
  if (filterExamType) {
    var subIter = rootFolder.getFoldersByName(filterExamType);
    if (!subIter.hasNext()) {
      return { success: true, folderName: rootFolderName + '/' + filterExamType, reports: [] };
    }
    startFolder = subIter.next();
    startPath = rootFolderName + '/' + filterExamType;
  }

  var results = [];
  var stack = [{ folder: startFolder, path: startPath }];
  var maxFiles = 500;

  while (stack.length > 0 && results.length < maxFiles) {
    var current = stack.pop();
    var files = current.folder.getFiles();
    while (files.hasNext() && results.length < maxFiles) {
      var f = files.next();
      if (f.isTrashed()) continue;
      var serialized = wsSerializeFile(f, '', current.path);
      if (filterSampleId && serialized.sampleId !== filterSampleId) continue;
      if (filterExamId && serialized.examinationId !== filterExamId) continue;
      results.push(serialized);
    }
    var subFolders = current.folder.getFolders();
    while (subFolders.hasNext()) {
      var sf = subFolders.next();
      stack.push({ folder: sf, path: current.path + '/' + sf.getName() });
    }
  }

  return {
    success: true,
    folderName: startPath,
    reports: results
  };
}

/**
 * 5. deleteWaterSampleReport(body)
 * Moves a file in the Water Sample Reports folder to Trash (reversible) ONLY when
 * WATER_SAMPLE_ALLOW_DELETE === "true" and authorized by token.
 */
function deleteWaterSampleReport(body) {
  var allowDelete = String(PropertiesService.getScriptProperties().getProperty('WATER_SAMPLE_ALLOW_DELETE') || '').toLowerCase() === 'true';
  if (!allowDelete) {
    return {
      success: false,
      code: 'DELETE_DISABLED',
      error: 'Delete operation is disabled. Enable Script Property WATER_SAMPLE_ALLOW_DELETE=true if authorized.'
    };
  }
  var driveFileId = String(body.driveFileId || '').trim();
  if (!driveFileId) {
    return { success: false, code: 'MISSING_FILE_ID', error: 'driveFileId is required.' };
  }
  var rootFolderName = wsGetRootFolderName();
  var file = DriveApp.getFileById(driveFileId);
  if (!wsVerifyFileInsideRoot(file, rootFolderName)) {
    return { success: false, code: 'FORBIDDEN_FOLDER', error: 'Refusing to delete file outside the Water Sample Reports folder.' };
  }
  file.setTrashed(true);
  return {
    success: true,
    driveFileId: driveFileId,
    trashed: true,
    deletedAt: new Date().toISOString()
  };
}

function doGet() {
  var tokenConfigured = Boolean(
    String(
      PropertiesService.getScriptProperties().getProperty('WATER_SAMPLE_UPLOAD_TOKEN') ||
      PropertiesService.getScriptProperties().getProperty('UPLOAD_TOKEN') ||
      ''
    ).trim()
  );
  return wsJsonResponse({
    success: true,
    service: 'PHC Bhada Water Sample Workflow Reports API',
    account: wsGetEffectiveEmail(),
    folderName: wsGetRootFolderName(),
    tokenProtected: tokenConfigured,
    privateStorage: true,
    supportedActions: ['upload', 'get', 'download', 'list', 'delete'],
    timestamp: new Date().toISOString()
  });
}

function doPost(e) {
  try {
    if (!e || !e.postData || !e.postData.contents) {
      return wsJsonResponse({ success: false, code: 'EMPTY_BODY', error: 'Empty request body.' });
    }
    var body = JSON.parse(e.postData.contents);
    var auth = wsVerifyToken(body.token);
    if (!auth.ok) {
      return wsJsonResponse({ success: false, code: 'UNAUTHORIZED', error: auth.error });
    }

    var action = String(body.action || 'upload').trim().toLowerCase();
    var rl = wsCheckRateLimit(action);
    if (!rl.ok) {
      return wsJsonResponse({ success: false, code: 'RATE_LIMITED', error: rl.error });
    }

    switch (action) {
      case 'upload':
      case 'uploadwatersamplereport':
        return wsJsonResponse(uploadWaterSampleReport(body));
      case 'get':
      case 'getwatersamplereport':
        return wsJsonResponse(getWaterSampleReport(body));
      case 'download':
      case 'downloadwatersamplereport':
        return wsJsonResponse(downloadWaterSampleReport(body));
      case 'list':
      case 'listwatersamplereports':
        return wsJsonResponse(listWaterSampleReports(body));
      case 'delete':
      case 'deletewatersamplereport':
        return wsJsonResponse(deleteWaterSampleReport(body));
      default:
        return wsJsonResponse({ success: false, code: 'UNKNOWN_ACTION', error: 'Unsupported action: ' + action });
    }
  } catch (err) {
    return wsJsonResponse({
      success: false,
      code: 'GAS_ERROR',
      error: err && err.message ? err.message : String(err)
    });
  }
}
