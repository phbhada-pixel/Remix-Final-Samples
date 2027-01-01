// Google Drive REST v3 helper using client-side OAuth Bearer tokens.
// Zero server-side OAuth secrets or redirect flows — tokens come from Authorization: Bearer <token>.
// Strictly enforces that uploaded files go ONLY to the configured Google Drive account (nhpbhada@gmail.com).

const DRIVE_API_BASE = 'https://www.googleapis.com/drive/v3';
const DRIVE_UPLOAD_BASE = 'https://www.googleapis.com/upload/drive/v3';
const NWBDCP_ROOT_FOLDER = 'PHC_Bhada_NWBDCP_Reports';
const DENGUE_ROOT_FOLDER = 'PHC_Bhada_Dengue_Reports';

export const REQUIRED_DRIVE_EMAIL = String(
  process.env.GOOGLE_DRIVE_ACCOUNT_EMAIL || 'nhpbhada@gmail.com'
).trim().toLowerCase();

function formatBytes(bytes) {
  const n = Number(bytes) || 0;
  if (n >= 1024 * 1024) return `${(n / (1024 * 1024)).toFixed(2)} MB`;
  return `${(n / 1024).toFixed(1)} KB`;
}

function escapeDriveQueryValue(val) {
  return String(val || '').replace(/\\/g, '\\\\').replace(/'/g, "\\'");
}

export function extractBearerToken(req) {
  const header = String(req?.headers?.authorization || '').trim();
  const match = header.match(/^Bearer\s+(.+)$/i);
  return match ? match[1].trim() : '';
}

async function driveRequest(url, accessToken, options = {}) {
  const res = await fetch(url, {
    ...options,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      ...(options.headers || {})
    }
  });

  if (!res.ok) {
    const bodyText = await res.text().catch(() => '');
    let message = `Google Drive API error (${res.status})`;
    try {
      const parsed = JSON.parse(bodyText);
      message = parsed?.error?.message || message;
    } catch {
      if (bodyText) message = `${message}: ${bodyText.slice(0, 200)}`;
    }
    const err = new Error(message);
    err.statusCode = res.status === 401 || res.status === 403 ? res.status : 502;
    err.code = res.status === 401 ? 'GOOGLE_AUTH_EXPIRED' : 'GOOGLE_DRIVE_ERROR';
    throw err;
  }

  return res.json();
}

export async function verifyGoogleDriveAccount(accessToken, expectedEmail = REQUIRED_DRIVE_EMAIL) {
  if (!accessToken) {
    const err = new Error(`Google Drive (${expectedEmail}) साठी आधी "Sign in with Google" वर क्लिक करून लॉगिन करा.`);
    err.statusCode = 401;
    err.code = 'GOOGLE_AUTH_REQUIRED';
    throw err;
  }

  const about = await driveRequest(
    `${DRIVE_API_BASE}/about?fields=user(emailAddress,displayName)`,
    accessToken
  );

  const actualEmail = String(about?.user?.emailAddress || '').trim().toLowerCase();
  const targetEmail = String(expectedEmail || REQUIRED_DRIVE_EMAIL).trim().toLowerCase();

  if (!actualEmail || actualEmail !== targetEmail) {
    const err = new Error(
      `⚠️ चुकीचे Google खाते (${actualEmail || 'अज्ञात'}). सर्व फाईल्स फक्त ${targetEmail} या Google Drive वरच अपलोड करणे अनिवार्य आहे.`
    );
    err.statusCode = 403;
    err.code = 'GOOGLE_DRIVE_WRONG_ACCOUNT';
    err.actualEmail = actualEmail;
    err.expectedEmail = targetEmail;
    throw err;
  }

  return {
    email: actualEmail,
    displayName: about?.user?.displayName || actualEmail
  };
}

export async function findOrCreateDriveFolder(accessToken, folderName, parentId = null) {
  const safeName = escapeDriveQueryValue(folderName);
  let query = `mimeType = 'application/vnd.google-apps.folder' and name = '${safeName}' and trashed = false`;
  if (parentId) {
    query += ` and '${escapeDriveQueryValue(parentId)}' in parents`;
  }

  const searchUrl = `${DRIVE_API_BASE}/files?q=${encodeURIComponent(query)}&fields=files(id,name)&pageSize=1`;
  const existing = await driveRequest(searchUrl, accessToken);
  if (existing?.files && existing.files.length > 0) {
    return existing.files[0].id;
  }

  const metadata = {
    name: folderName,
    mimeType: 'application/vnd.google-apps.folder',
    ...(parentId ? { parents: [parentId] } : {})
  };

  const created = await driveRequest(`${DRIVE_API_BASE}/files?fields=id,name`, accessToken, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(metadata)
  });

  return created.id;
}

export async function uploadFileToGoogleDrive({
  accessToken,
  sampleId,
  fileName,
  fileBuffer,
  ext,
  mimeType,
  module = 'NWBDCP'
}) {
  // Always verify the OAuth token actually belongs to nhpbhada@gmail.com before creating/uploading anything
  const verifiedUser = await verifyGoogleDriveAccount(accessToken, REQUIRED_DRIVE_EMAIL);

  const cleanSampleId = String(sampleId || `GENERIC_${Date.now()}`).replace(/[^a-zA-Z0-9_\-]/g, '_');
  const yearFolder = String(new Date().getFullYear());
  const monthFolder = String(new Date().getMonth() + 1).padStart(2, '0');
  const rootFolderName = String(module).toUpperCase() === 'DENGUE' ? DENGUE_ROOT_FOLDER : NWBDCP_ROOT_FOLDER;

  const rootId = await findOrCreateDriveFolder(accessToken, rootFolderName);
  const yearId = await findOrCreateDriveFolder(accessToken, yearFolder, rootId);
  const monthId = await findOrCreateDriveFolder(accessToken, monthFolder, yearId);

  const safeExt = String(ext || 'pdf').toLowerCase().replace(/[^a-z0-9]/g, '') || 'pdf';
  const savedFileName = `REP_${cleanSampleId}_${Date.now()}.${safeExt}`;
  const folderPath = `${rootFolderName}/${yearFolder}/${monthFolder}`;

  const metadata = {
    name: savedFileName,
    description: `PHC Bhada ${module} Lab Report — ID: ${cleanSampleId} (Original: ${fileName})`,
    parents: [monthId]
  };

  const boundary = `phc_bhada_drive_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const metaPart = Buffer.from(
    `--${boundary}\r\n` +
    `Content-Type: application/json; charset=UTF-8\r\n\r\n` +
    `${JSON.stringify(metadata)}\r\n` +
    `--${boundary}\r\n` +
    `Content-Type: ${mimeType || 'application/octet-stream'}\r\n\r\n`,
    'utf8'
  );
  const endPart = Buffer.from(`\r\n--${boundary}--\r\n`, 'utf8');
  const multipartBody = Buffer.concat([metaPart, fileBuffer, endPart]);

  const uploadUrl = `${DRIVE_UPLOAD_BASE}/files?uploadType=multipart&fields=id,name,mimeType,size,webViewLink,webContentLink`;
  const uploaded = await driveRequest(uploadUrl, accessToken, {
    method: 'POST',
    headers: {
      'Content-Type': `multipart/related; boundary=${boundary}`,
      'Content-Length': String(multipartBody.length)
    },
    body: multipartBody
  });

  const driveFileId = uploaded.id;
  const webViewLink = uploaded.webViewLink || `https://drive.google.com/file/d/${driveFileId}/view`;
  const webContentLink = uploaded.webContentLink || `https://drive.google.com/uc?export=download&id=${driveFileId}`;
  const previewUrl = `https://drive.google.com/file/d/${driveFileId}/preview`;
  const uploadedAt = new Date().toISOString();

  return {
    driveFileId,
    fileName: String(fileName || savedFileName),
    savedFileName,
    folderPath,
    mimeType: uploaded.mimeType || mimeType || 'application/octet-stream',
    fileSizeBytes: fileBuffer.length,
    fileSize: formatBytes(fileBuffer.length),
    webViewLink,
    webContentLink,
    previewUrl,
    uploadedAt,
    uploadedBy: verifiedUser.email
  };
}

export function getAppsScriptDriveUrl() {
  const url = String(process.env.GOOGLE_APPS_SCRIPT_DRIVE_URL || '').trim();
  return isValidAppsScriptUrl(url) ? url : '';
}

export function getAppsScriptUploadToken() {
  return String(process.env.GOOGLE_APPS_SCRIPT_UPLOAD_TOKEN || '').trim();
}

export function isValidAppsScriptUrl(rawUrl) {
  const s = String(rawUrl || '').trim();
  if (!s) return false;
  try {
    const parsed = new URL(s);
    if (parsed.protocol !== 'https:') return false;
    if (parsed.hostname !== 'script.google.com') return false;
    return /^\/macros\/s\/[A-Za-z0-9_\-]+\/exec\/?$/.test(parsed.pathname);
  } catch {
    return false;
  }
}

export async function uploadFileViaAppsScript({
  appsScriptUrl,
  uploadToken = '',
  sampleId,
  fileName,
  fileBuffer,
  ext,
  mimeType,
  module = 'NWBDCP'
}) {
  const targetUrl = String(appsScriptUrl || getAppsScriptDriveUrl() || '').trim();
  if (!isValidAppsScriptUrl(targetUrl)) {
    const err = new Error('अवैध Google Apps Script Web App URL. कृपया https://script.google.com/macros/s/.../exec अशी योग्य URL वापरा.');
    err.statusCode = 400;
    err.code = 'INVALID_APPS_SCRIPT_URL';
    throw err;
  }

  const payload = {
    sampleId: String(sampleId || `GENERIC_${Date.now()}`),
    fileName: String(fileName || `report.${ext || 'pdf'}`),
    ext: String(ext || 'pdf').toLowerCase(),
    mimeType: String(mimeType || 'application/octet-stream'),
    module: String(module || 'NWBDCP').toUpperCase() === 'DENGUE' ? 'DENGUE' : 'NWBDCP',
    fileData: Buffer.isBuffer(fileBuffer) ? fileBuffer.toString('base64') : String(fileBuffer || '')
  };
  if (uploadToken) {
    payload.token = String(uploadToken);
  }

  const res = await fetch(targetUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    redirect: 'follow',
    body: JSON.stringify(payload)
  });

  const text = await res.text().catch(() => '');
  let parsed = null;
  try {
    parsed = JSON.parse(text);
  } catch {
    let finalHost = '';
    try { finalHost = new URL(res.url || targetUrl).hostname; } catch {}
    const lowerText = text.toLowerCase();
    let reason = `HTTP ${res.status}`;
    if (res.status === 403 || lowerText.includes('access denied')) {
      reason = 'HTTP 403 (Access denied) — Google Apps Script Web App मध्ये "Execute as: Me (nhpbhada@gmail.com)" आणि "Who has access: Anyone" निवडून नवीन Deployment तयार करा आणि त्याची नवीन /exec URL अपडेट करा.';
    } else if (finalHost === 'accounts.google.com' || lowerText.includes('servicelogin')) {
      reason = 'Google Login पेजवर redirect झाले — Web App मध्ये "Who has access: Anyone" निवडून पुन्हा Deploy करा.';
    } else if (res.status === 404 || lowerText.includes('page not found') || lowerText.includes('unable to open the file')) {
      reason = 'HTTP 404 — Web App deployment काढून टाकले आहे किंवा URL चुकीची आहे. नवीन /exec URL तयार करा.';
    } else {
      reason = `Google Apps Script कडून अवैध प्रतिसाद आला (HTTP ${res.status}). कृपया Web App "Anyone" access सह Deploy केले आहे का आणि drive permissions मंजूर आहेत का ते तपासा.`;
    }
    const err = new Error(reason);
    err.statusCode = res.status === 403 ? 403 : 502;
    err.code = res.status === 403 ? 'APPS_SCRIPT_ACCESS_DENIED' : 'APPS_SCRIPT_BAD_RESPONSE';
    throw err;
  }

  if (!res.ok || !parsed || !parsed.success || !parsed.driveFileId) {
    const err = new Error(parsed?.error || `Google Apps Script upload failed (${res.status})`);
    err.statusCode = res.status >= 400 && res.status < 600 ? res.status : 502;
    err.code = 'APPS_SCRIPT_UPLOAD_ERROR';
    throw err;
  }

  const driveFileId = String(parsed.driveFileId);
  return {
    driveFileId,
    fileName: String(parsed.fileName || fileName),
    savedFileName: String(parsed.savedFileName || fileName),
    folderPath: String(parsed.folderPath || ''),
    mimeType: String(parsed.mimeType || mimeType || 'application/octet-stream'),
    fileSizeBytes: Number(parsed.fileSizeBytes) || (Buffer.isBuffer(fileBuffer) ? fileBuffer.length : 0),
    fileSize: String(parsed.fileSize || formatBytes(Buffer.isBuffer(fileBuffer) ? fileBuffer.length : 0)),
    webViewLink: String(parsed.webViewLink || `https://drive.google.com/file/d/${driveFileId}/view`),
    webContentLink: String(parsed.webContentLink || `https://drive.google.com/uc?export=download&id=${driveFileId}`),
    previewUrl: String(parsed.previewUrl || `https://drive.google.com/file/d/${driveFileId}/preview`),
    uploadedAt: String(parsed.uploadedAt || new Date().toISOString()),
    uploadedBy: String(parsed.uploadedBy || REQUIRED_DRIVE_EMAIL).trim().toLowerCase()
  };
}

export function validateReportFileBuffer(fileBuffer, ext) {
  const e = String(ext || '').trim().toLowerCase();
  if (!Buffer.isBuffer(fileBuffer) || fileBuffer.length === 0) {
    return { valid: false, error: '⚠️ फाईल डेटा रिकामा किंवा अवैध आहे.' };
  }
  if (fileBuffer.length > 15 * 1024 * 1024) {
    return { valid: false, error: '⚠️ फाईलचा आकार १५ MB पेक्षा जास्त असू शकत नाही.' };
  }
  if (fileBuffer.length < 4) {
    return { valid: false, error: '⚠️ अवैध किंवा खराब फाईल आहे.' };
  }
  const b0 = fileBuffer[0], b1 = fileBuffer[1], b2 = fileBuffer[2], b3 = fileBuffer[3];
  let ok = false;
  if (e === 'pdf') {
    ok = b0 === 0x25 && b1 === 0x50 && b2 === 0x44 && b3 === 0x46; // %PDF
  } else if (e === 'jpg' || e === 'jpeg') {
    ok = b0 === 0xFF && b1 === 0xD8 && b2 === 0xFF;
  } else if (e === 'png') {
    ok = b0 === 0x89 && b1 === 0x50 && b2 === 0x4E && b3 === 0x47;
  } else if (e === 'webp') {
    ok = fileBuffer.length >= 12
      && b0 === 0x52 && b1 === 0x49 && b2 === 0x46 && b3 === 0x46 // RIFF
      && fileBuffer[8] === 0x57 && fileBuffer[9] === 0x45 && fileBuffer[10] === 0x42 && fileBuffer[11] === 0x50; // WEBP
  } else {
    return { valid: false, error: `⚠️ अवैध फाईल प्रकार (.${e}). फक्त PDF, JPG, JPEG, PNG किंवा WEBP फाईल निवडा.` };
  }
  return ok
    ? { valid: true }
    : { valid: false, error: `⚠️ फाईलची सामग्री .${e.toUpperCase()} फॉरमॅटशी जुळत नाही. कृपया खरी अहवाल फाईल निवडा.` };
}


