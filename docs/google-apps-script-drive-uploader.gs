/**
 * PHC Bhada — Google Drive Auto-Uploader Web App (No User Sign-In Required)
 *
 * SETUP (One-time, inside nhpbhada@gmail.com Google account):
 * 1. Open https://script.google.com while signed in as nhpbhada@gmail.com
 * 2. Click "New project", delete existing code, paste this ENTIRE file, and Save.
 * 3. (Optional security — recommended for server-mode AI Studio):
 *    Project Settings -> Script Properties -> Add:
 *      Name: UPLOAD_TOKEN   |   Value: <any strong random secret>
 *    Then put the SAME value in AI Studio Secrets as GOOGLE_APPS_SCRIPT_UPLOAD_TOKEN.
 *    (Leave empty if uploading directly from static GitHub Pages without a server.)
 *    To rotate the token later, update both values — no code change needed.
 * 4. Click Deploy -> New deployment -> Select type: Web app
 *      - Description: PHC Bhada Drive Uploader
 *      - Execute as: Me (nhpbhada@gmail.com)
 *      - Who has access: Anyone
 * 5. Authorize permissions once when Google asks, then copy the Web App URL
 *    (it looks like: https://script.google.com/macros/s/.../exec)
 * 6. Paste that URL into the app's "Auto-Upload सेटअप" modal (or GOOGLE_APPS_SCRIPT_DRIVE_URL env var).
 */

var ALLOWED_EXTENSIONS = {
  pdf: 'application/pdf',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp'
};

var MAX_FILE_BYTES = 15 * 1024 * 1024; // 15 MB
var RATE_LIMIT_PER_MINUTE = 20;
var RATE_LIMIT_PER_DAY = 200;
var NWBDCP_ROOT_FOLDER = 'PHC_Bhada_NWBDCP_Reports';
var DENGUE_ROOT_FOLDER = 'PHC_Bhada_Dengue_Reports';

function jsonResponse(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function getEffectiveEmailSafe() {
  try {
    return String(Session.getEffectiveUser().getEmail() || '').trim().toLowerCase() || 'nhpbhada@gmail.com';
  } catch (err) {
    return 'nhpbhada@gmail.com';
  }
}

function timingSafeEqual(a, b) {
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

function unsignedByte(b) {
  return (b < 0 ? b + 256 : b);
}

function isValidFileSignature(bytes, ext) {
  if (!bytes || bytes.length < 4) return false;
  var b0 = unsignedByte(bytes[0]);
  var b1 = unsignedByte(bytes[1]);
  var b2 = unsignedByte(bytes[2]);
  var b3 = unsignedByte(bytes[3]);

  if (ext === 'pdf') {
    // %PDF
    return b0 === 0x25 && b1 === 0x50 && b2 === 0x44 && b3 === 0x46;
  }
  if (ext === 'jpg' || ext === 'jpeg') {
    // FF D8 FF
    return b0 === 0xFF && b1 === 0xD8 && b2 === 0xFF;
  }
  if (ext === 'png') {
    // 89 50 4E 47
    return b0 === 0x89 && b1 === 0x50 && b2 === 0x4E && b3 === 0x47;
  }
  if (ext === 'webp') {
    // RIFF....WEBP
    if (bytes.length < 12) return false;
    return (
      b0 === 0x52 && b1 === 0x49 && b2 === 0x46 && b3 === 0x46 &&
      unsignedByte(bytes[8]) === 0x57 &&
      unsignedByte(bytes[9]) === 0x45 &&
      unsignedByte(bytes[10]) === 0x42 &&
      unsignedByte(bytes[11]) === 0x50
    );
  }
  return false;
}

function checkRateLimit() {
  try {
    var cache = CacheService.getScriptCache();
    var now = new Date();
    var minKey = 'rl_m_' + now.getUTCFullYear() + now.getUTCMonth() + now.getUTCDate() + '_' + now.getUTCHours() + '_' + now.getUTCMinutes();
    var dayKey = 'rl_d_' + now.getUTCFullYear() + now.getUTCMonth() + now.getUTCDate();

    var minCount = parseInt(cache.get(minKey) || '0', 10) || 0;
    if (minCount >= RATE_LIMIT_PER_MINUTE) {
      return { ok: false, error: 'Too many uploads per minute. Please wait a moment and try again.' };
    }
    var dayCount = parseInt(cache.get(dayKey) || '0', 10) || 0;
    if (dayCount >= RATE_LIMIT_PER_DAY) {
      return { ok: false, error: 'Daily upload limit reached. Please contact PHC admin.' };
    }

    cache.put(minKey, String(minCount + 1), 120);
    cache.put(dayKey, String(dayCount + 1), 21600);
    return { ok: true };
  } catch (err) {
    return { ok: true };
  }
}

function getOrCreateFolder(name, parentFolder) {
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

function formatBytes(bytes) {
  var n = Number(bytes) || 0;
  if (n >= 1024 * 1024) {
    return (n / (1024 * 1024)).toFixed(2) + ' MB';
  }
  return (n / 1024).toFixed(1) + ' KB';
}

function doGet() {
  var tokenRequired = Boolean(PropertiesService.getScriptProperties().getProperty('UPLOAD_TOKEN'));
  return jsonResponse({
    success: true,
    service: 'PHC Bhada Google Drive Uploader',
    account: getEffectiveEmailSafe(),
    tokenProtected: tokenRequired,
    timestamp: new Date().toISOString()
  });
}

function doPost(e) {
  try {
    if (!e || !e.postData || !e.postData.contents) {
      return jsonResponse({ success: false, error: 'Empty request body' });
    }

    var body = JSON.parse(e.postData.contents);
    var requiredToken = PropertiesService.getScriptProperties().getProperty('UPLOAD_TOKEN');
    if (requiredToken && !timingSafeEqual(body.token || '', requiredToken)) {
      return jsonResponse({ success: false, error: 'Unauthorized upload token' });
    }

    var rl = checkRateLimit();
    if (!rl.ok) {
      return jsonResponse({ success: false, error: rl.error });
    }

    var fileName = String(body.fileName || 'report.pdf').trim();
    var extMatch = fileName.match(/\.([a-zA-Z0-9]+)$/);
    var ext = extMatch ? extMatch[1].toLowerCase() : String(body.ext || 'pdf').toLowerCase();
    if (!ALLOWED_EXTENSIONS[ext]) {
      return jsonResponse({
        success: false,
        error: 'Invalid file type (.' + ext + '). Allowed: PDF, JPG, JPEG, PNG, WEBP'
      });
    }

    var rawFileData = String(body.fileData || '');
    var base64Data = rawFileData.indexOf(';base64,') >= 0
      ? rawFileData.split(';base64,')[1]
      : rawFileData;
    if (!base64Data) {
      return jsonResponse({ success: false, error: 'Missing base64 fileData' });
    }

    var decodedBytes = Utilities.base64Decode(base64Data);
    if (!decodedBytes || decodedBytes.length === 0) {
      return jsonResponse({ success: false, error: 'Decoded file is empty' });
    }
    if (decodedBytes.length > MAX_FILE_BYTES) {
      return jsonResponse({ success: false, error: 'File exceeds 15 MB limit' });
    }
    if (!isValidFileSignature(decodedBytes, ext)) {
      return jsonResponse({
        success: false,
        error: 'File content does not match .' + ext + ' format.'
      });
    }

    var mimeType = ALLOWED_EXTENSIONS[ext];
    var moduleName = String(body.module || 'NWBDCP').toUpperCase() === 'DENGUE' ? 'DENGUE' : 'NWBDCP';
    var cleanSampleId = String(body.sampleId || ('GENERIC_' + Date.now())).replace(/[^a-zA-Z0-9_\-]/g, '_');

    var now = new Date();
    var yearFolder = String(now.getFullYear());
    var monthFolder = ('0' + (now.getMonth() + 1)).slice(-2);
    var rootName = moduleName === 'DENGUE' ? DENGUE_ROOT_FOLDER : NWBDCP_ROOT_FOLDER;

    var rootFolder = getOrCreateFolder(rootName, null);
    var yearDir = getOrCreateFolder(yearFolder, rootFolder);
    var monthDir = getOrCreateFolder(monthFolder, yearDir);

    var savedFileName = 'REP_' + cleanSampleId + '_' + Date.now() + '.' + ext;
    var blob = Utilities.newBlob(decodedBytes, mimeType, savedFileName);
    var file = monthDir.createFile(blob);
    file.setDescription('PHC Bhada ' + moduleName + ' Lab Report — ID: ' + cleanSampleId + ' (Original: ' + fileName + ')');
    file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);

    var fileId = file.getId();
    var viewUrl = 'https://drive.google.com/file/d/' + fileId + '/view';
    var downloadUrl = 'https://drive.google.com/uc?export=download&id=' + fileId;
    var previewUrl = 'https://drive.google.com/file/d/' + fileId + '/preview';

    return jsonResponse({
      success: true,
      driveFileId: fileId,
      fileName: fileName,
      savedFileName: savedFileName,
      folderPath: rootName + '/' + yearFolder + '/' + monthFolder,
      mimeType: mimeType,
      fileSizeBytes: decodedBytes.length,
      fileSize: formatBytes(decodedBytes.length),
      webViewLink: viewUrl,
      webContentLink: downloadUrl,
      previewUrl: previewUrl,
      uploadedAt: now.toISOString(),
      uploadedBy: getEffectiveEmailSafe()
    });
  } catch (err) {
    return jsonResponse({
      success: false,
      error: err && err.message ? err.message : String(err)
    });
  }
}
