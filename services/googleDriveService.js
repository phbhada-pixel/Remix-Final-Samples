// Google Drive REST v3 helper using client-side OAuth Bearer tokens.
// Zero server-side OAuth secrets or redirect flows — tokens come from Authorization: Bearer <token>.

const DRIVE_API_BASE = 'https://www.googleapis.com/drive/v3';
const DRIVE_UPLOAD_BASE = 'https://www.googleapis.com/upload/drive/v3';
const ROOT_FOLDER_NAME = 'PHC_Bhada_NWBDCP_Reports';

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
  userEmail = ''
}) {
  if (!accessToken) {
    const err = new Error('Google Drive साठी आधी "Sign in with Google" वर क्लिक करून लॉगिन करा.');
    err.statusCode = 401;
    err.code = 'GOOGLE_AUTH_REQUIRED';
    throw err;
  }

  const cleanSampleId = String(sampleId || `GENERIC_${Date.now()}`).replace(/[^a-zA-Z0-9_\-]/g, '_');
  const yearFolder = String(new Date().getFullYear());
  const monthFolder = String(new Date().getMonth() + 1).padStart(2, '0');

  const rootId = await findOrCreateDriveFolder(accessToken, ROOT_FOLDER_NAME);
  const yearId = await findOrCreateDriveFolder(accessToken, yearFolder, rootId);
  const monthId = await findOrCreateDriveFolder(accessToken, monthFolder, yearId);

  const safeExt = String(ext || 'pdf').toLowerCase().replace(/[^a-z0-9]/g, '') || 'pdf';
  const savedFileName = `REP_${cleanSampleId}_${Date.now()}.${safeExt}`;
  const folderPath = `${ROOT_FOLDER_NAME}/${yearFolder}/${monthFolder}`;

  const metadata = {
    name: savedFileName,
    description: `PHC Bhada NWBDCP Lab Report — Sample: ${cleanSampleId} (Original: ${fileName})`,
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
    uploadedBy: userEmail || 'Google Drive User'
  };
}
