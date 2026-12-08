import { buildDriveFolderPath } from '../utils/academicRules';

export interface DriveItem {
  id: string;
  name: string;
  mimeType: string;
  webViewLink?: string;
  createdTime?: string;
  size?: string;
}

const DRIVE_API = 'https://www.googleapis.com/drive/v3';
const DRIVE_UPLOAD_API = 'https://www.googleapis.com/upload/drive/v3';
const SHEETS_API = 'https://sheets.googleapis.com/v4/spreadsheets';

function authHeaders(accessToken: string, extra?: Record<string, string>) {
  return {
    Authorization: `Bearer ${accessToken}`,
    ...extra,
  };
}

async function extractGoogleApiError(res: Response, fallback: string): Promise<string> {
  try {
    const body = (await res.json()) as {
      error?: { message?: string; status?: string };
    };
    if (res.status === 401) {
      return 'Token akses Google telah kedaluwarsa. Klik "Hubungkan Ulang Akun Google".';
    }
    const detail = body?.error?.message;
    return detail ? `${fallback} (${res.status}: ${detail})` : `${fallback} (${res.status}).`;
  } catch {
    return `${fallback} (${res.status}).`;
  }
}

export async function listDriveFolders(
  accessToken: string,
  parentId?: string
): Promise<DriveItem[]> {
  const qParts = [
    "mimeType = 'application/vnd.google-apps.folder'",
    'trashed = false',
  ];
  if (parentId) {
    qParts.push(`'${parentId.replace(/'/g, "\\'")}' in parents`);
  }
  const url = `${DRIVE_API}/files?q=${encodeURIComponent(
    qParts.join(' and ')
  )}&fields=files(id,name,mimeType,webViewLink,createdTime)&orderBy=name`;

  const res = await fetch(url, { headers: authHeaders(accessToken) });
  if (!res.ok) {
    throw new Error(await extractGoogleApiError(res, 'Gagal memuat folder Google Drive'));
  }
  const data = (await res.json()) as { files?: DriveItem[] };
  return data.files ?? [];
}

export async function listDrivePdfFiles(
  accessToken: string,
  folderId?: string
): Promise<DriveItem[]> {
  const qParts = ["mimeType = 'application/pdf'", 'trashed = false'];
  if (folderId) {
    qParts.push(`'${folderId.replace(/'/g, "\\'")}' in parents`);
  }
  const url = `${DRIVE_API}/files?q=${encodeURIComponent(
    qParts.join(' and ')
  )}&fields=files(id,name,mimeType,webViewLink,createdTime,size)&orderBy=createdTime desc&pageSize=50`;

  const res = await fetch(url, { headers: authHeaders(accessToken) });
  if (!res.ok) {
    throw new Error(await extractGoogleApiError(res, 'Gagal memuat daftar arsip PDF'));
  }
  const data = (await res.json()) as { files?: DriveItem[] };
  return data.files ?? [];
}

async function findOrCreateFolder(
  accessToken: string,
  name: string,
  parentId?: string
): Promise<string> {
  const escapedName = name.replace(/'/g, "\\'");
  const qParts = [
    "mimeType = 'application/vnd.google-apps.folder'",
    `name = '${escapedName}'`,
    'trashed = false',
  ];
  if (parentId) {
    qParts.push(`'${parentId.replace(/'/g, "\\'")}' in parents`);
  }

  const searchUrl = `${DRIVE_API}/files?q=${encodeURIComponent(
    qParts.join(' and ')
  )}&fields=files(id,name)`;
  const searchRes = await fetch(searchUrl, { headers: authHeaders(accessToken) });
  if (!searchRes.ok) {
    throw new Error(`Gagal mencari folder "${name}" di Google Drive.`);
  }
  const searchData = (await searchRes.json()) as { files?: DriveItem[] };
  if (searchData.files && searchData.files.length > 0) {
    return searchData.files[0].id;
  }

  const createRes = await fetch(`${DRIVE_API}/files`, {
    method: 'POST',
    headers: authHeaders(accessToken, { 'Content-Type': 'application/json' }),
    body: JSON.stringify({
      name,
      mimeType: 'application/vnd.google-apps.folder',
      ...(parentId ? { parents: [parentId] } : {}),
    }),
  });

  if (!createRes.ok) {
    throw new Error(`Gagal membuat folder "${name}" di Google Drive.`);
  }
  const created = (await createRes.json()) as { id: string };
  return created.id;
}

export async function ensurePkbmArchiveFolderTree(
  accessToken: string,
  params: {
    academicYearLabel: string;
    semester: 'Ganjil' | 'Genap';
    programName: string;
    className: string;
    rootParentId?: string;
  }
): Promise<{ folderId: string; pathSegments: string[] }> {
  const segments = buildDriveFolderPath(params);
  let currentParent = params.rootParentId;
  for (const segment of segments) {
    currentParent = await findOrCreateFolder(accessToken, segment, currentParent);
  }
  return { folderId: currentParent!, pathSegments: segments };
}

export async function uploadPdfToDrive(
  accessToken: string,
  params: {
    blob: Blob;
    filename: string;
    folderId: string;
  }
): Promise<DriveItem> {
  const metadata = {
    name: params.filename,
    mimeType: 'application/pdf',
    parents: [params.folderId],
  };

  const form = new FormData();
  form.append(
    'metadata',
    new Blob([JSON.stringify(metadata)], { type: 'application/json' })
  );
  form.append('file', params.blob, params.filename);

  const res = await fetch(
    `${DRIVE_UPLOAD_API}/files?uploadType=multipart&fields=id,name,mimeType,webViewLink,createdTime,size`,
    {
      method: 'POST',
      headers: authHeaders(accessToken),
      body: form,
    }
  );

  if (!res.ok) {
    throw new Error(`Gagal mengunggah PDF ke Google Drive (${res.status}).`);
  }
  return (await res.json()) as DriveItem;
}

export async function downloadDrivePdf(
  accessToken: string,
  fileId: string
): Promise<Blob> {
  const res = await fetch(`${DRIVE_API}/files/${fileId}?alt=media`, {
    headers: authHeaders(accessToken),
  });
  if (!res.ok) {
    throw new Error(`Gagal mengunduh arsip PDF dari Google Drive (${res.status}).`);
  }
  return await res.blob();
}

function formatA1Range(sheetTitle: string, cell = 'A1'): string {
  const escaped = sheetTitle.replace(/'/g, "''");
  return `'${escaped}'!${cell}`;
}

export interface BackupSheetTab {
  title: string;
  rows: Array<Array<string | number>>;
}

export async function createGoogleSpreadsheetWithRows(
  accessToken: string,
  params: {
    title: string;
    sheetTitle: string;
    rows: Array<Array<string | number>>;
  }
): Promise<{ spreadsheetId: string; spreadsheetUrl: string }> {
  const createRes = await fetch(SHEETS_API, {
    method: 'POST',
    headers: authHeaders(accessToken, { 'Content-Type': 'application/json' }),
    body: JSON.stringify({
      properties: { title: params.title },
      sheets: [{ properties: { title: params.sheetTitle } }],
    }),
  });

  if (!createRes.ok) {
    throw new Error(await extractGoogleApiError(createRes, 'Gagal membuat Google Spreadsheet'));
  }

  const created = (await createRes.json()) as {
    spreadsheetId: string;
    spreadsheetUrl: string;
  };

  const range = formatA1Range(params.sheetTitle, 'A1');
  const updateRes = await fetch(
    `${SHEETS_API}/${created.spreadsheetId}/values/${encodeURIComponent(
      range
    )}?valueInputOption=USER_ENTERED`,
    {
      method: 'PUT',
      headers: authHeaders(accessToken, { 'Content-Type': 'application/json' }),
      body: JSON.stringify({ values: params.rows }),
    }
  );

  if (!updateRes.ok) {
    throw new Error(await extractGoogleApiError(updateRes, 'Spreadsheet dibuat, namun gagal mengisi data'));
  }

  return created;
}

export async function createMultiSheetBackupSpreadsheet(
  accessToken: string,
  params: {
    title: string;
    sheets: BackupSheetTab[];
    rootParentId?: string;
  }
): Promise<{ spreadsheetId: string; spreadsheetUrl: string; totalRows: number }> {
  const createRes = await fetch(SHEETS_API, {
    method: 'POST',
    headers: authHeaders(accessToken, { 'Content-Type': 'application/json' }),
    body: JSON.stringify({
      properties: { title: params.title },
      sheets: params.sheets.map((s) => ({
        properties: {
          title: s.title,
          gridProperties: { frozenRowCount: 1 },
        },
      })),
    }),
  });

  if (!createRes.ok) {
    throw new Error(
      await extractGoogleApiError(createRes, 'Gagal membuat Spreadsheet backup otomatis')
    );
  }

  const created = (await createRes.json()) as {
    spreadsheetId: string;
    spreadsheetUrl: string;
  };

  const batchRes = await fetch(
    `${SHEETS_API}/${created.spreadsheetId}/values:batchUpdate`,
    {
      method: 'POST',
      headers: authHeaders(accessToken, { 'Content-Type': 'application/json' }),
      body: JSON.stringify({
        valueInputOption: 'USER_ENTERED',
        data: params.sheets.map((s) => ({
          range: formatA1Range(s.title, 'A1'),
          values: s.rows,
        })),
      }),
    }
  );

  if (!batchRes.ok) {
    throw new Error(
      await extractGoogleApiError(batchRes, 'Spreadsheet backup dibuat, namun gagal mengisi baris data')
    );
  }

  // Optionally place inside "ARSIP RAPORT PKBM MUZAKKI / BACKUP DATA" folder in Google Drive
  try {
    const rootId = await findOrCreateFolder(
      accessToken,
      'ARSIP RAPORT PKBM MUZAKKI',
      params.rootParentId
    );
    const backupFolderId = await findOrCreateFolder(accessToken, 'BACKUP DATA', rootId);
    await fetch(
      `${DRIVE_API}/files/${created.spreadsheetId}?addParents=${encodeURIComponent(backupFolderId)}&fields=id`,
      {
        method: 'PATCH',
        headers: authHeaders(accessToken),
      }
    );
  } catch {
    // Tetap berhasil jika spreadsheet sudah terbuat meski pemindahan folder dilewati
  }

  const totalRows = params.sheets.reduce((sum, s) => sum + Math.max(0, s.rows.length - 1), 0);
  return { ...created, totalRows };
}

export async function syncExistingBackupSpreadsheet(
  accessToken: string,
  params: {
    spreadsheetId: string;
    sheets: BackupSheetTab[];
  }
): Promise<{ spreadsheetId: string; spreadsheetUrl: string; totalRows: number }> {
  const metaRes = await fetch(
    `${SHEETS_API}/${params.spreadsheetId}?fields=spreadsheetUrl,sheets.properties.title`,
    { headers: authHeaders(accessToken) }
  );
  if (!metaRes.ok) {
    throw new Error(
      await extractGoogleApiError(metaRes, 'Gagal memeriksa Spreadsheet backup yang dipilih')
    );
  }

  const meta = (await metaRes.json()) as {
    spreadsheetUrl: string;
    sheets?: Array<{ properties: { title: string } }>;
  };
  const existingTitles = new Set((meta.sheets ?? []).map((s) => s.properties.title));
  const missingTabs = params.sheets.filter((s) => !existingTitles.has(s.title));

  if (missingTabs.length > 0) {
    const addRes = await fetch(`${SHEETS_API}/${params.spreadsheetId}:batchUpdate`, {
      method: 'POST',
      headers: authHeaders(accessToken, { 'Content-Type': 'application/json' }),
      body: JSON.stringify({
        requests: missingTabs.map((s) => ({
          addSheet: {
            properties: {
              title: s.title,
              gridProperties: { frozenRowCount: 1 },
            },
          },
        })),
      }),
    });
    if (!addRes.ok) {
      throw new Error(
        await extractGoogleApiError(addRes, 'Gagal menambahkan tab baru ke Spreadsheet backup')
      );
    }
  }

  const clearRes = await fetch(
    `${SHEETS_API}/${params.spreadsheetId}/values:batchClear`,
    {
      method: 'POST',
      headers: authHeaders(accessToken, { 'Content-Type': 'application/json' }),
      body: JSON.stringify({
        ranges: params.sheets.map((s) => `'${s.title.replace(/'/g, "''")}'`),
      }),
    }
  );
  if (!clearRes.ok) {
    throw new Error(
      await extractGoogleApiError(clearRes, 'Gagal membersihkan isi lama Spreadsheet backup')
    );
  }

  const batchRes = await fetch(
    `${SHEETS_API}/${params.spreadsheetId}/values:batchUpdate`,
    {
      method: 'POST',
      headers: authHeaders(accessToken, { 'Content-Type': 'application/json' }),
      body: JSON.stringify({
        valueInputOption: 'USER_ENTERED',
        data: params.sheets.map((s) => ({
          range: formatA1Range(s.title, 'A1'),
          values: s.rows,
        })),
      }),
    }
  );
  if (!batchRes.ok) {
    throw new Error(
      await extractGoogleApiError(batchRes, 'Gagal memperbarui baris data ke Spreadsheet backup')
    );
  }

  const totalRows = params.sheets.reduce((sum, s) => sum + Math.max(0, s.rows.length - 1), 0);
  return {
    spreadsheetId: params.spreadsheetId,
    spreadsheetUrl:
      meta.spreadsheetUrl ||
      `https://docs.google.com/spreadsheets/d/${params.spreadsheetId}/edit`,
    totalRows,
  };
}

export async function readGoogleSheetTabMetadataAndRows(
  accessToken: string,
  spreadsheetId: string,
  preferredSheetName?: string
): Promise<{
  title: string;
  sheetNames: string[];
  activeSheetName: string;
  values: string[][];
}> {
  const metaRes = await fetch(
    `${SHEETS_API}/${spreadsheetId}?fields=properties.title,sheets.properties.title`,
    { headers: authHeaders(accessToken) }
  );
  if (!metaRes.ok) {
    throw new Error(await extractGoogleApiError(metaRes, 'Gagal membaca metadata Google Sheet'));
  }

  const meta = (await metaRes.json()) as {
    properties: { title: string };
    sheets: Array<{ properties: { title: string } }>;
  };

  const sheetNames = meta.sheets.map((s) => s.properties.title);
  const activeSheetName =
    preferredSheetName && sheetNames.includes(preferredSheetName)
      ? preferredSheetName
      : sheetNames[0];

  if (!activeSheetName) {
    return {
      title: meta.properties.title,
      sheetNames: [],
      activeSheetName: '',
      values: [],
    };
  }

  const valRes = await fetch(
    `${SHEETS_API}/${spreadsheetId}/values/${encodeURIComponent(`'${activeSheetName.replace(/'/g, "''")}'`)}`,
    { headers: authHeaders(accessToken) }
  );
  if (!valRes.ok) {
    throw new Error(
      await extractGoogleApiError(valRes, `Gagal membaca isi sheet "${activeSheetName}"`)
    );
  }

  const valData = (await valRes.json()) as { values?: string[][] };
  return {
    title: meta.properties.title,
    sheetNames,
    activeSheetName,
    values: valData.values ?? [],
  };
}
