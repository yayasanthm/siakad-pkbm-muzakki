import React, { useState } from 'react';
import {
  AlertCircle,
  CloudUpload,
  Download,
  FileSpreadsheet,
  FolderOpen,
  RefreshCw,
} from 'lucide-react';
import { useAcademic } from '../context/AcademicContext';
import { getGoogleAccessToken } from '../lib/firebase';
import {
  createGoogleSpreadsheetWithRows,
  downloadDrivePdf,
  ensurePkbmArchiveFolderTree,
  listDriveFolders,
  listDrivePdfFiles,
  readGoogleSheetTabMetadataAndRows,
  uploadPdfToDrive,
  type DriveItem,
} from '../services/googleWorkspace';
import { buildReportCardSnapshot } from '../utils/academicRules';
import {
  generateStudentReportPdfBlob,
  triggerBlobDownload,
} from '../utils/pdfGenerator';

export const GoogleIntegrationView: React.FC = () => {
  const {
    dataset,
    selectedAcademicYearId,
    googleAccessToken,
    connectGoogleWorkspace,
    authError,
    clearAuthError,
    notify,
    updateDataset,
    persistRecord,
    isLoading,
  } = useAcademic();

  const [folders, setFolders] = useState<DriveItem[]>([]);
  const [selectedFolderId, setSelectedFolderId] = useState<string>('');
  const [driveFiles, setDriveFiles] = useState<DriveItem[]>([]);
  const [spreadsheetIdInput, setSpreadsheetIdInput] = useState('');
  const [sheetPreview, setSheetPreview] = useState<{
    title: string;
    sheetNames: string[];
    activeSheetName: string;
    rows: string[][];
  } | null>(null);
  const [busy, setBusy] = useState(false);
  const [workspaceError, setWorkspaceError] = useState<string | null>(null);

  const isConnected = Boolean(googleAccessToken);

  const handleRefreshDrive = async (tokenOverride?: string) => {
    const token = tokenOverride ?? googleAccessToken ?? getGoogleAccessToken();
    if (!token) {
      notify('error', 'Hubungkan akun Google terlebih dahulu.');
      return;
    }
    setBusy(true);
    setWorkspaceError(null);
    try {
      const [fList, pList] = await Promise.all([
        listDriveFolders(token),
        listDrivePdfFiles(token, selectedFolderId || undefined),
      ]);
      setFolders(fList);
      setDriveFiles(pList);
      notify('success', 'Daftar folder & arsip Google Drive diperbarui.');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal mengakses Google Drive.';
      setWorkspaceError(msg);
      notify('error', msg);
    } finally {
      setBusy(false);
    }
  };

  const handleConnectGoogle = async () => {
    setWorkspaceError(null);
    clearAuthError();
    const ok = await connectGoogleWorkspace();
    const freshToken = getGoogleAccessToken();
    if (ok && freshToken) {
      await handleRefreshDrive(freshToken);
    }
  };

  const handleCreateStructureAndUploadClass = async () => {
    if (!googleAccessToken) {
      notify('error', 'Akun Google Drive belum terhubung.');
      return;
    }
    const ay =
      dataset.academicYears.find((y) => y.id === selectedAcademicYearId) ??
      dataset.academicYears[0];
    setBusy(true);
    try {
      let uploadedCount = 0;
      for (const stu of dataset.students.slice(0, 3)) {
        const snap = buildReportCardSnapshot(dataset, stu.id, ay.id);
        if (!snap) continue;
        const { folderId } = await ensurePkbmArchiveFolderTree(googleAccessToken, {
          academicYearLabel: ay.label,
          semester: ay.semester,
          programName: snap.program.name,
          className: snap.schoolClass.name,
          rootParentId: selectedFolderId || undefined,
        });
        const { blob, filename } = await generateStudentReportPdfBlob(snap);
        const uploaded = await uploadPdfToDrive(googleAccessToken, {
          blob,
          filename,
          folderId,
        });
        uploadedCount++;

        const rcId = `rc_${stu.id}_${ay.id}`;
        const existingRc = dataset.reportCards.find((r) => r.id === rcId);
        const nextRc = {
          id: rcId,
          studentId: stu.id,
          classId: stu.classId,
          programId: stu.programId,
          academicYearId: ay.id,
          status: 'diarsipkan' as const,
          locked: true,
          snapshot: snap,
          driveFileId: uploaded.id,
          driveWebViewLink: uploaded.webViewLink,
          updatedAt: new Date().toISOString(),
        };
        await persistRecord('report_cards', nextRc);
        updateDataset((prev) => ({
          ...prev,
          reportCards: [
            ...prev.reportCards.filter((r) => r.id !== nextRc.id),
            ...(existingRc ? [nextRc] : [nextRc]),
          ],
        }));
      }
      await handleRefreshDrive();
      notify(
        'success',
        `Struktur folder ARSIP RAPORT PKBM MUZAKKI dibuat & ${uploadedCount} PDF diarsipkan.`
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal mengarsipkan raport ke Drive.';
      setWorkspaceError(msg);
      notify('error', msg);
    } finally {
      setBusy(false);
    }
  };

  const handleExportStudentsToSheets = async () => {
    if (!googleAccessToken) {
      notify('error', 'Hubungkan akun Google terlebih dahulu.');
      return;
    }
    setBusy(true);
    try {
      const header = [
        'NIS',
        'NISN',
        'Nama Lengkap',
        'L/P',
        'Program',
        'Kelas',
        'Fase',
        'Status',
      ];
      const rows = dataset.students.map((s) => {
        const prog =
          dataset.programs.find((p) => p.id === s.programId)?.name ?? s.programId;
        const cls =
          dataset.classes.find((c) => c.id === s.classId)?.name ?? s.classId;
        return [
          s.nis,
          s.nisn,
          s.fullName,
          s.gender,
          prog,
          cls,
          s.phase,
          s.status,
        ];
      });

      const created = await createGoogleSpreadsheetWithRows(googleAccessToken, {
        title: `Data Peserta Didik - ${dataset.institution.displayName}`,
        sheetTitle: 'Peserta Didik',
        rows: [header, ...rows],
      });
      notify(
        'success',
        `Spreadsheet "${dataset.institution.displayName}" berhasil dibuat di Google Sheets.`
      );
      setSpreadsheetIdInput(created.spreadsheetId);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal mengekspor ke Google Sheets.';
      setWorkspaceError(msg);
      notify('error', msg);
    } finally {
      setBusy(false);
    }
  };

  const handleReadSheet = async () => {
    if (!googleAccessToken || !spreadsheetIdInput.trim()) return;
    setBusy(true);
    try {
      const data = await readGoogleSheetTabMetadataAndRows(
        googleAccessToken,
        spreadsheetIdInput.trim()
      );
      setSheetPreview({
        title: data.title,
        sheetNames: data.sheetNames,
        activeSheetName: data.activeSheetName,
        rows: data.values.slice(0, 10),
      });
      notify('success', `Berhasil membaca sheet "${data.activeSheetName}".`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal membaca Google Sheet.';
      setWorkspaceError(msg);
      notify('error', msg);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900">
            Integrasi Google Drive & Google Sheets
          </h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Arsip otomatis PDF raport ke struktur folder Google Drive serta ekspor/impor data via Google Sheets.
          </p>
        </div>

        <button
          type="button"
          disabled={isLoading || busy}
          onClick={() => void handleConnectGoogle()}
          className="px-4 py-2 bg-[#114B32] hover:bg-[#0b3523] text-white text-xs font-semibold rounded-lg whitespace-nowrap disabled:opacity-50"
        >
          {isLoading
            ? 'Menghubungkan...'
            : isConnected
            ? 'Hubungkan Ulang Akun Google'
            : 'Hubungkan Akun Google'}
        </button>
      </div>

      {(workspaceError || authError) && (
        <div
          role="alert"
          className="p-4 rounded-xl bg-red-50 border border-red-200 text-xs text-red-900 flex items-start gap-2.5"
        >
          <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
          <div className="flex-1 space-y-1">
            <p className="font-semibold">Kendala Koneksi Google Workspace</p>
            <p className="leading-relaxed [overflow-wrap:anywhere]">
              {workspaceError || authError}
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setWorkspaceError(null);
              clearAuthError();
            }}
            aria-label="Tutup pesan galat koneksi"
            className="text-red-500 hover:text-red-800 font-semibold"
          >
            ×
          </button>
        </div>
      )}

      {/* Status & Folder Structure Card */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900">
              Status Koneksi & Google Drive
            </h2>
            <span
              className={`text-xs font-semibold ${
                isConnected ? 'text-[#114B32]' : 'text-amber-700'
              }`}
            >
              {isConnected
                ? 'Terhubung (Token OAuth Aktif di Memori)'
                : 'Belum Terhubung'}
            </span>
          </div>

          <div className="text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-lg p-3 space-y-1 font-mono">
            <p className="font-sans font-semibold text-slate-800">
              Struktur Folder Arsip Otomatis:
            </p>
            <p>ARSIP RAPORT PKBM MUZAKKI</p>
            <p className="pl-3">├── 2026-2027 / SEMESTER GANJIL</p>
            <p className="pl-6">├── PAKET A / KELAS 4 · KELAS 5 · KELAS 6</p>
            <p className="pl-6">├── PAKET B / KELAS 7 · KELAS 8 · KELAS 9</p>
            <p className="pl-6">└── PAKET C / KELAS 10 · KELAS 11 · KELAS 12</p>
            <p className="pl-3">└── SEMESTER GENAP / PAKET A · PAKET B · PAKET C</p>
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-medium text-slate-700">
              Pilih Folder Induk Google Drive (Opsional)
            </label>
            <div className="flex gap-2">
              <select
                value={selectedFolderId}
                onChange={(e) => setSelectedFolderId(e.target.value)}
                disabled={!isConnected}
                className="flex-1 px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
              >
                <option value="">My Drive (Root)</option>
                {folders.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.name}
                  </option>
                ))}
              </select>
              <button
                type="button"
                disabled={!isConnected || busy}
                onClick={() => void handleRefreshDrive()}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium bg-slate-100 hover:bg-slate-200 rounded-lg disabled:opacity-50"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Muat Folder
              </button>
            </div>
          </div>

          <button
            type="button"
            disabled={!isConnected || busy}
            onClick={() => void handleCreateStructureAndUploadClass()}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-[#114B32] hover:bg-[#0b3523] text-white text-sm font-semibold rounded-lg disabled:opacity-50"
          >
            <CloudUpload className="w-4 h-4" />
            Buat Struktur & Arsipkan Contoh PDF ke Drive
          </button>

          {!isConnected && (
            <p className="text-xs text-slate-500">
              Catatan: Aplikasi tetap dapat membuat dan mengunduh PDF secara penuh meskipun Google Drive belum dihubungkan.
            </p>
          )}
        </div>

        {/* Google Sheets Card */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <div className="flex items-center gap-2">
            <FileSpreadsheet className="w-5 h-5 text-[#114B32]" />
            <h2 className="text-base font-bold text-slate-900">
              Google Sheets Ekspor & Impor
            </h2>
          </div>
          <p className="text-xs text-slate-600">
            Ekspor daftar peserta didik langsung ke Google Spreadsheet baru atau baca data dari Spreadsheet ID yang ada.
          </p>

          <button
            type="button"
            disabled={!isConnected || busy}
            onClick={() => void handleExportStudentsToSheets()}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold rounded-lg disabled:opacity-50"
          >
            <FileSpreadsheet className="w-4 h-4" />
            Export Data Siswa ke Google Sheets Baru
          </button>

          <div className="pt-2 border-t border-slate-100 space-y-2">
            <label className="block text-xs font-medium text-slate-700">
              Baca Google Spreadsheet (Masukkan Spreadsheet ID)
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={spreadsheetIdInput}
                onChange={(e) => setSpreadsheetIdInput(e.target.value)}
                placeholder="1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgvE2upms"
                className="flex-1 px-3 py-2 text-xs border border-slate-200 rounded-lg font-mono"
              />
              <button
                type="button"
                disabled={!isConnected || busy}
                onClick={() => void handleReadSheet()}
                className="px-3 py-2 text-xs font-semibold bg-slate-100 hover:bg-slate-200 rounded-lg disabled:opacity-50"
              >
                Baca Sheet
              </button>
            </div>
          </div>

          {sheetPreview && (
            <div className="border border-slate-200 rounded-lg p-3 text-xs space-y-2">
              <p className="font-semibold text-slate-800">
                {sheetPreview.title} — Tab: {sheetPreview.activeSheetName}
              </p>
              <div className="overflow-x-auto max-h-40">
                <table className="w-full border-collapse">
                  <tbody>
                    {sheetPreview.rows.map((r, i) => (
                      <tr key={i} className="border-b border-slate-100">
                        {r.map((cell, ci) => (
                          <td key={ci} className="py-1 px-2 text-slate-700">
                            {cell}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Drive File List */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="p-4 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <FolderOpen className="w-4 h-4 text-[#114B32]" />
            <h2 className="text-sm font-bold text-slate-900">
              Daftar File PDF di Google Drive
            </h2>
          </div>
        </div>
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
            <tr>
              <th className="py-3 px-4">Nama Berkas</th>
              <th className="py-3 px-4">Waktu Unggah</th>
              <th className="py-3 px-4 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {driveFiles.length === 0 ? (
              <tr>
                <td colSpan={3} className="py-8 text-center text-xs text-slate-500">
                  {isConnected
                    ? 'Klik "Muat Folder" untuk menampilkan berkas PDF arsip dari Google Drive Anda.'
                    : 'Hubungkan akun Google untuk melihat berkas arsip Google Drive.'}
                </td>
              </tr>
            ) : (
              driveFiles.map((f) => (
                <tr key={f.id}>
                  <td className="py-3 px-4 font-medium text-slate-900">{f.name}</td>
                  <td className="py-3 px-4 text-xs text-slate-500">
                    {f.createdTime
                      ? new Date(f.createdTime).toLocaleString('id-ID')
                      : '-'}
                  </td>
                  <td className="py-3 px-4 text-right">
                    <button
                      type="button"
                      onClick={async () => {
                        if (!googleAccessToken) return;
                        const blob = await downloadDrivePdf(googleAccessToken, f.id);
                        triggerBlobDownload(blob, f.name);
                      }}
                      className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium bg-slate-100 hover:bg-slate-200 rounded-lg"
                    >
                      <Download className="w-3.5 h-3.5" />
                      Download
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
