import test from 'node:test';
import assert from 'node:assert/strict';

import {
  REQUIRED_DRIVE_EMAIL,
  extractBearerToken,
  verifyGoogleDriveAccount,
  uploadFileToGoogleDrive,
  isValidAppsScriptUrl,
  uploadFileViaAppsScript,
  validateReportFileBuffer
} from '../services/googleDriveService.js';

test('REQUIRED_DRIVE_EMAIL defaults strictly to nhpbhada@gmail.com', () => {
  assert.equal(REQUIRED_DRIVE_EMAIL, 'nhpbhada@gmail.com');
});

test('extractBearerToken extracts bearer token case-insensitively', () => {
  assert.equal(extractBearerToken({ headers: { authorization: 'Bearer abc.123' } }), 'abc.123');
  assert.equal(extractBearerToken({ headers: { authorization: 'bearer xyz' } }), 'xyz');
  assert.equal(extractBearerToken({ headers: {} }), '');
});

test('verifyGoogleDriveAccount throws 401 when access token is missing', async () => {
  await assert.rejects(
    () => verifyGoogleDriveAccount(''),
    (err) => {
      assert.equal(err.statusCode, 401);
      assert.equal(err.code, 'GOOGLE_AUTH_REQUIRED');
      assert.match(err.message, /nhpbhada@gmail\.com/);
      return true;
    }
  );
});

test('uploadFileToGoogleDrive rejects non-nhpbhada@gmail.com accounts before creating folders or uploading', async (t) => {
  const calls = [];
  const originalFetch = global.fetch;
  t.after(() => { global.fetch = originalFetch; });

  global.fetch = async (url, options = {}) => {
    calls.push({ url: String(url), method: options.method || 'GET' });
    return new Response(
      JSON.stringify({ user: { emailAddress: 'otheruser@gmail.com', displayName: 'Other User' } }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );
  };

  await assert.rejects(
    () => uploadFileToGoogleDrive({
      accessToken: 'fake-token',
      sampleId: 'WS-101',
      fileName: 'report.pdf',
      fileBuffer: Buffer.from('%PDF-1.4 test'),
      ext: 'pdf',
      mimeType: 'application/pdf',
      module: 'NWBDCP'
    }),
    (err) => {
      assert.equal(err.statusCode, 403);
      assert.equal(err.code, 'GOOGLE_DRIVE_WRONG_ACCOUNT');
      assert.equal(err.actualEmail, 'otheruser@gmail.com');
      assert.equal(err.expectedEmail, 'nhpbhada@gmail.com');
      return true;
    }
  );

  // Only the initial /drive/v3/about check should run; zero POST requests allowed
  assert.equal(calls.length, 1);
  assert.equal(calls[0].method, 'GET');
  assert.match(calls[0].url, /\/drive\/v3\/about/);
});

test('uploadFileToGoogleDrive accepts nhpbhada@gmail.com (case-insensitive) and routes DENGUE vs NWBDCP folders', async (t) => {
  const originalFetch = global.fetch;
  t.after(() => { global.fetch = originalFetch; });

  const folderNamesCreatedOrChecked = [];
  let folderCounter = 0;

  global.fetch = async (url, options = {}) => {
    const u = String(url);
    if (u.includes('/drive/v3/about')) {
      return new Response(
        JSON.stringify({ user: { emailAddress: 'NHPBhada@Gmail.com', displayName: 'PHC Bhada' } }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    }
    if (u.includes('/drive/v3/files?q=')) {
      return new Response(JSON.stringify({ files: [] }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' }
      });
    }
    if (u.includes('/drive/v3/files?fields=')) {
      const body = JSON.parse(options.body);
      folderNamesCreatedOrChecked.push(body.name);
      folderCounter += 1;
      return new Response(JSON.stringify({ id: `folder_${folderCounter}`, name: body.name }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' }
      });
    }
    if (u.includes('/upload/drive/v3/files?uploadType=multipart')) {
      return new Response(
        JSON.stringify({
          id: 'drive_file_999',
          name: 'REP_PT_1_DENGUE.pdf',
          mimeType: 'application/pdf',
          webViewLink: 'https://drive.google.com/file/d/drive_file_999/view',
          webContentLink: 'https://drive.google.com/uc?export=download&id=drive_file_999'
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    }
    throw new Error(`Unexpected fetch URL: ${u}`);
  };

  const result = await uploadFileToGoogleDrive({
    accessToken: 'valid-nhpbhada-token',
    sampleId: 'PT-1',
    fileName: 'dengue.pdf',
    fileBuffer: Buffer.from('%PDF-1.4 dengue'),
    ext: 'pdf',
    mimeType: 'application/pdf',
    module: 'DENGUE'
  });

  assert.equal(result.uploadedBy, 'nhpbhada@gmail.com');
  assert.equal(result.driveFileId, 'drive_file_999');
  assert.equal(folderNamesCreatedOrChecked[0], 'PHC_Bhada_Dengue_Reports');
  assert.match(result.folderPath, /^PHC_Bhada_Dengue_Reports\/\d{4}\/\d{2}$/);
  assert.equal(result.previewUrl, 'https://drive.google.com/file/d/drive_file_999/preview');
});

test('isValidAppsScriptUrl enforces strict HTTPS script.google.com/macros/s/*/exec allowlist', () => {
  assert.equal(isValidAppsScriptUrl('https://script.google.com/macros/s/AKfycbx123_abc-456/exec'), true);
  assert.equal(isValidAppsScriptUrl('https://script.google.com/macros/s/AKfycbx123/exec/'), true);
  assert.equal(isValidAppsScriptUrl('http://script.google.com/macros/s/AKfycbx123/exec'), false);
  assert.equal(isValidAppsScriptUrl('https://script.google.com/macros/s/AKfycbx123/dev'), false);
  assert.equal(isValidAppsScriptUrl('https://evil.example.com/macros/s/AKfycbx123/exec'), false);
  assert.equal(isValidAppsScriptUrl('javascript:alert(1)'), false);
  assert.equal(isValidAppsScriptUrl(''), false);
});

test('uploadFileViaAppsScript posts CORS-safe JSON payload and returns Drive file metadata', async (t) => {
  const originalFetch = global.fetch;
  t.after(() => { global.fetch = originalFetch; });

  let captured = null;
  global.fetch = async (url, options = {}) => {
    captured = { url: String(url), options, body: JSON.parse(options.body) };
    return new Response(JSON.stringify({
      success: true,
      driveFileId: 'gas_file_777',
      fileName: 'lab.pdf',
      savedFileName: 'REP_NWBDCP-1_777.pdf',
      folderPath: 'PHC_Bhada_NWBDCP_Reports/2026/12',
      mimeType: 'application/pdf',
      fileSize: '12.4 KB',
      webViewLink: 'https://drive.google.com/file/d/gas_file_777/view',
      webContentLink: 'https://drive.google.com/uc?export=download&id=gas_file_777',
      previewUrl: 'https://drive.google.com/file/d/gas_file_777/preview',
      uploadedBy: 'nhpbhada@gmail.com'
    }), { status: 200, headers: { 'Content-Type': 'application/json' } });
  };

  const url = 'https://script.google.com/macros/s/AKfycbxTEST123/exec';
  const result = await uploadFileViaAppsScript({
    appsScriptUrl: url,
    uploadToken: 'server-secret-token',
    sampleId: 'NWBDCP-1',
    fileName: 'lab.pdf',
    fileBuffer: Buffer.from('%PDF-1.4 sample'),
    ext: 'pdf',
    mimeType: 'application/pdf',
    module: 'NWBDCP'
  });

  assert.equal(captured.url, url);
  assert.equal(captured.options.method, 'POST');
  assert.equal(captured.options.headers['Content-Type'], 'text/plain;charset=utf-8');
  assert.equal(captured.body.token, 'server-secret-token');
  assert.equal(captured.body.module, 'NWBDCP');
  assert.equal(captured.body.fileData, Buffer.from('%PDF-1.4 sample').toString('base64'));
  assert.equal(result.driveFileId, 'gas_file_777');
  assert.equal(result.uploadedBy, 'nhpbhada@gmail.com');

  await assert.rejects(
    () => uploadFileViaAppsScript({
      appsScriptUrl: 'https://evil.example.com/exec',
      fileName: 'lab.pdf',
      fileBuffer: Buffer.from('x')
    }),
    (err) => err.code === 'INVALID_APPS_SCRIPT_URL'
  );
});

test('validateReportFileBuffer accepts real PDF/JPEG/PNG/WEBP signatures and blocks fake files', () => {
  assert.equal(validateReportFileBuffer(Buffer.from('%PDF-1.4\nhello'), 'pdf').valid, true);
  assert.equal(validateReportFileBuffer(Buffer.from([0xFF, 0xD8, 0xFF, 0xE0, 0x00]), 'jpg').valid, true);
  assert.equal(validateReportFileBuffer(Buffer.from([0xFF, 0xD8, 0xFF, 0xE1, 0x00]), 'jpeg').valid, true);
  assert.equal(validateReportFileBuffer(Buffer.from([0x89, 0x50, 0x4E, 0x47, 0x0D]), 'png').valid, true);
  assert.equal(validateReportFileBuffer(Buffer.from('RIFF\x00\x00\x00\x00WEBP', 'binary'), 'webp').valid, true);

  assert.equal(validateReportFileBuffer(Buffer.from('<script>alert(1)</script>'), 'pdf').valid, false);
  assert.equal(validateReportFileBuffer(Buffer.from('not an image'), 'png').valid, false);
  assert.equal(validateReportFileBuffer(Buffer.from(''), 'pdf').valid, false);
  assert.equal(validateReportFileBuffer(Buffer.from('%PDF-1.4'), 'exe').valid, false);
});


