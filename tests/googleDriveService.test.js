import test from 'node:test';
import assert from 'node:assert/strict';

import {
  REQUIRED_DRIVE_EMAIL,
  extractBearerToken,
  verifyGoogleDriveAccount,
  uploadFileToGoogleDrive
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
