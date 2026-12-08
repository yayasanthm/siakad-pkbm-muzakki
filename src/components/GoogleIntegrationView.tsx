import React, { useState } from 'react';
import {
  AlertCircle,
  CloudUpload,
  DatabaseBackup,
  Download,
  ExternalLink,
  FileSpreadsheet,
  FolderOpen,
  RefreshCw,
} from 'lucide-react';
import { useAcademic } from '../context/AcademicContext';
import { getGoogleAccessToken } from '../lib/firebase';
import {
  createGoogleSpreadsheetWithRows,
  createMultiSheetBackupSpreadsheet,
  downloadDrivePdf,
  ensurePkbmArchiveFolderTree,
  listDriveFolders,
  listDrivePdfFiles,
  readGoogleSheetTabMetadataAndRows,
  syncExistingBackupSpreadsheet,
  uploadPdfToDrive,
  type BackupSheetTab,
  type DriveItem,
} from '../services/googleWorkspace';
import { buildReportCardSnapshot } from '../utils/academicRules';
import {
  generateStudentReportPdfBlob,
  triggerBlobDownload,
} from '../utils/pdfGenerator';
import { ConfirmDialog } from './ConfirmDialog';

const LAST_BACKUP_META_KEY = 'pkbm_muzakki_last_sheet_backup_v1';

interface BackupMeta {
  spreadsheetId: string;
  spreadsheetUrl: string;
  title: string;
  updatedAt: string;
  tabCount: number;
  totalRows: number;
}

function loadLastBackupMeta(): BackupMeta | null {
  try {
    const raw = localStorage.getItem(LAST_BACKUP_META_KEY);
    return raw ? (JSON.parse(raw) as BackupMeta) : null;
  } catch {
    return null;
  }
}

function saveLastBackupMeta(meta: BackupMeta): void {
  try {
    localStorage.setItem(LAST_BACKUP_META_KEY, JSON.stringify(meta));
  } catch {
    // ignore storage quota errors
  }
}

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
  const [lastBackup, setLastBackup] = useState<BackupMeta | null>(() => loadLastBackupMeta());
  const [confirmOverwriteOpen, setConfirmOverwriteOpen] = useState(false);
  const [sheetPreview, setSheetPreview] = useState<{
    spreadsheetId: string;
    title: string;
    sheetNames: string[];
    activeSheetName: string;
    rows: string[][];
  } | null>(null);
  const [busy, setBusy] = useState(false);
  const [workspaceError, setWorkspaceError] = useState<string | null>(null);

  const isConnected = Boolean(googleAccessToken);

  const buildBackupTabs = (): BackupSheetTab[] => {
    const progName = (id: string) =>
      dataset.programs.find((p) => p.id === id)?.name ?? id;
    const className = (id: string) =>
      dataset.classes.find((c) => c.id === id)?.name ?? id;
    const studentName = (id: string) =>
      dataset.students.find((s) => s.id === id)?.fullName ?? id;
    const studentNis = (id: string) =>
      dataset.students.find((s) => s.id === id)?.nis ?? '';
    const subjectName = (id: string) =>
      dataset.subjects.find((s) => s.id === id)?.name ?? id;
    const ayLabel = (id: string) => {
      const ay = dataset.academicYears.find((a) => a.id === id);
      return ay ? `${ay.label} (${ay.semester})` : id;
    };

    return [
      {
        title: 'Identitas Lembaga',
        rows: [
          ['Field', 'Nilai'],
          ['Nama Lembaga', dataset.institution.name],
          ['Nama Tampilan', dataset.institution.displayName],
          ['NPSN', dataset.institution.npsn || '-'],
          ['Alamat', dataset.institution.address],
          ['Nomor HP', dataset.institution.phone],
          ['Email', dataset.institution.email || '-'],
          ['Kode Pos', dataset.institution.postalCode || '-'],
          ['Kepala PKBM', dataset.institution.principalName],
          ['Waktu Backup', new Date().toLocaleString('id-ID')],
        ],
      },
      {
        title: 'Peserta Didik',
        rows: [
          ['NIS', 'NISN', 'Nama Lengkap', 'L/P', 'Program', 'Kelas', 'Fase', 'Tahun Masuk', 'Status', 'Alamat'],
          ...dataset.students.map((s) => [
            s.nis,
            s.nisn,
            s.fullName,
            s.gender,
            progName(s.programId),
            className(s.classId),
            s.phase,
            s.entryYear,
            s.status,
            s.address ?? '',
          ]),
        ],
      },
      {
        title: 'Guru & Tutor',
        rows: [
          ['Nama Lengkap', 'L/P', 'NIP', 'NUPTK', 'Pendidikan', 'Telepon', 'Email', 'Wali Kelas', 'Status'],
          ...dataset.teachers.map((t) => [
            t.fullName,
            t.gender,
            t.nip ?? '',
            t.nuptk ?? '',
            t.lastEducation ?? '',
            t.phone ?? '',
            t.email ?? '',
            t.isHomeroom ? 'Ya' : 'Tidak',
            t.status,
          ]),
        ],
      },
      {
        title: 'Kelas & Paket',
        rows: [
          ['ID Kelas', 'Program', 'Nama Kelas', 'Tingkat', 'Fase', 'Wali Kelas'],
          ...dataset.classes.map((c) => [
            c.id,
            progName(c.programId),
            c.name,
            c.gradeLevel,
            c.phase,
            dataset.teachers.find((t) => t.id === c.homeroomTeacherId)?.fullName ?? '-',
          ]),
        ],
      },
      {
        title: 'Mata Pelajaran',
        rows: [
          ['Kode', 'Program', 'Kelas', 'Mata Pelajaran', 'Kelompok', 'Fase', 'SKK', 'Capaian Pembelajaran'],
          ...dataset.subjects.map((sub) => [
            sub.code,
            progName(sub.programId),
            className(sub.classId),
            sub.name,
            sub.group,
            sub.phase,
            sub.skk,
            sub.learningOutcome,
          ]),
        ],
      },
      {
        title: 'Nilai Mapel',
        rows: [
          ['Tahun/Sem', 'NIS', 'Nama Siswa', 'Kelas', 'Mata Pelajaran', 'Formatif', 'Sumatif', 'Tugas', 'Praktik', 'Proyek', 'Akhir', 'Nilai Akhir', 'Predikat', 'Deskripsi Capaian'],
          ...dataset.grades.map((g) => [
            ayLabel(g.academicYearId),
            studentNis(g.studentId),
            studentName(g.studentId),
            className(g.classId),
            subjectName(g.subjectId),
            g.formative,
            g.summative,
            g.assignments,
            g.practice,
            g.project,
            g.finalAssessment,
            g.finalScore,
            g.predicate,
            g.competencyDescription,
          ]),
        ],
      },
      {
        title: 'Pemberdayaan',
        rows: [
          ['Tahun/Sem', 'NIS', 'Nama Siswa', 'Kegiatan', 'Aspek', 'Predikat/Skor', 'Deskripsi Perkembangan'],
          ...dataset.empowerments.map((e) => [
            ayLabel(e.academicYearId),
            studentNis(e.studentId),
            studentName(e.studentId),
            e.activityName,
            e.aspect,
            e.scoreOrPredicate,
            e.developmentDescription,
          ]),
        ],
      },
      {
        title: 'Keterampilan',
        rows: [
          ['Tahun/Sem', 'NIS', 'Nama Siswa', 'Keterampilan', 'Materi', 'Praktik', 'Proyek', 'Produk', 'Predikat', 'Deskripsi'],
          ...dataset.skills.map((sk) => [
            ayLabel(sk.academicYearId),
            studentNis(sk.studentId),
            studentName(sk.studentId),
            sk.skillName,
            sk.material,
            sk.practiceScore,
            sk.projectScore,
            sk.productNote,
            sk.predicate,
            sk.competencyDescription,
          ]),
        ],
      },
      {
        title: 'Absensi',
        rows: [
          ['Tahun/Sem', 'NIS', 'Nama Siswa', 'Kelas', 'Sakit', 'Izin', 'Tanpa Keterangan'],
          ...dataset.attendance.map((a) => [
            ayLabel(a.academicYearId),
            studentNis(a.studentId),
            studentName(a.studentId),
            className(a.classId),
            a.sickDays,
            a.excusedDays,
            a.unexcusedDays,
          ]),
        ],
      },
      {
        title: 'Kokurikuler',
        rows: [
          ['Tahun/Sem', 'NIS', 'Nama Siswa', 'Kegiatan', 'Tema/Tujuan', 'Periode', 'Hasil'],
          ...dataset.cocurriculars.map((c) => [
            ayLabel(c.academicYearId),
            studentNis(c.studentId),
            studentName(c.studentId),
            c.activityName,
            c.themeOrObjective,
            c.period,
            c.outcome,
          ]),
        ],
      },
      {
        title: 'Ekstrakurikuler',
        rows: [
          ['Tahun/Sem', 'NIS', 'Nama Siswa', 'Kegiatan', 'Predikat', 'Catatan'],
          ...dataset.extracurriculars.map((ex) => [
            ayLabel(ex.academicYearId),
            studentNis(ex.studentId),
            studentName(ex.studentId),
            ex.activityName,
            ex.predicate,
            ex.notes,
          ]),
        ],
      },
      {
        title: 'Catatan & Kenaikan',
        rows: [
          ['Tahun/Sem', 'NIS', 'Nama Siswa', 'Catatan Wali Kelas', 'Keputusan Kenaikan', 'Target Kelas', 'Disetujui Kepala'],
          ...dataset.students.map((s) => {
            const note = dataset.homeroomNotes.find(
              (n) => n.studentId === s.id && n.academicYearId === selectedAcademicYearId
            );
            const prom = dataset.promotionDecisions.find(
              (p) => p.studentId === s.id && p.academicYearId === selectedAcademicYearId
            );
            return [
              ayLabel(selectedAcademicYearId),
              s.nis,
              s.fullName,
              note?.developmentSummary ?? '-',
              prom?.decision ?? '-',
              prom?.targetClassLabel ?? '-',
              prom?.approvedByPrincipal ? 'Ya' : 'Belum',
            ];
          }),
        ],
      },
    ];
  };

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
    const token = googleAccessToken ?? getGoogleAccessToken();
    if (!token) {
      notify('error', 'Akun Google Drive belum terhubung.');
      return;
    }
    const ay =
      dataset.academicYears.find((y) => y.id === selectedAcademicYearId) ??
      dataset.academicYears[0];
    setBusy(true);
    setWorkspaceError(null);
    try {
      let uploadedCount = 0;
      for (const stu of dataset.students.slice(0, 3)) {
        const snap = buildReportCardSnapshot(dataset, stu.id, ay.id);
        if (!snap) continue;
        const { folderId } = await ensurePkbmArchiveFolderTree(token, {
          academicYearLabel: ay.label,
          semester: ay.semester,
          programName: snap.program.name,
          className: snap.schoolClass.name,
          rootParentId: selectedFolderId || undefined,
        });
        const { blob, filename } = await generateStudentReportPdfBlob(snap);
        const uploaded = await uploadPdfToDrive(token, {
          blob,
          filename,
          folderId,
        });
        uploadedCount++;

        const rcId = `rc_${stu.id}_${ay.id}`;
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
            nextRc,
          ],
        }));
      }
      await handleRefreshDrive(token);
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

  const handleCreateFullBackupSheet = async () => {
    const token = googleAccessToken ?? getGoogleAccessToken();
    if (!token) {
      notify('error', 'Hubungkan akun Google terlebih dahulu.');
      return;
    }
    const ay =
      dataset.academicYears.find((y) => y.id === selectedAcademicYearId) ??
      dataset.academicYears[0];
    const tabs = buildBackupTabs();
    const dateStamp = new Date().toISOString().slice(0, 10);
    const title = `BACKUP SIAKAD ${dataset.institution.displayName} - ${ay.label.replace(/\//g, '-')} ${ay.semester.toUpperCase()} (${dateStamp})`;

    setBusy(true);
    setWorkspaceError(null);
    try {
      const created = await createMultiSheetBackupSpreadsheet(token, {
        title,
        sheets: tabs,
        rootParentId: selectedFolderId || undefined,
      });
      const meta: BackupMeta = {
        spreadsheetId: created.spreadsheetId,
        spreadsheetUrl: created.spreadsheetUrl,
        title,
        updatedAt: new Date().toISOString(),
        tabCount: tabs.length,
        totalRows: created.totalRows,
      };
      setLastBackup(meta);
      saveLastBackupMeta(meta);
      setSpreadsheetIdInput(created.spreadsheetId);
      updateDataset(
        (prev) => prev,
        {
          action: 'BACKUP_GOOGLE_SHEETS',
          entityType: 'google_sheets',
          entityId: created.spreadsheetId,
          detail: `Membuat backup otomatis ${tabs.length} tab (${created.totalRows} baris) ke Google Sheets.`,
        }
      );
      notify(
        'success',
        `Backup otomatis lengkap (${tabs.length} tab, ${created.totalRows} baris) berhasil dibuat di Google Sheets.`
      );
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Gagal membuat Spreadsheet backup otomatis.';
      setWorkspaceError(msg);
      notify('error', msg);
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmSyncExistingBackup = async () => {
    setConfirmOverwriteOpen(false);
    const token = googleAccessToken ?? getGoogleAccessToken();
    const targetId = lastBackup?.spreadsheetId || spreadsheetIdInput.trim();
    if (!token || !targetId) return;

    const tabs = buildBackupTabs();
    setBusy(true);
    setWorkspaceError(null);
    try {
      const synced = await syncExistingBackupSpreadsheet(token, {
        spreadsheetId: targetId,
        sheets: tabs,
      });
      const meta: BackupMeta = {
        spreadsheetId: synced.spreadsheetId,
        spreadsheetUrl: synced.spreadsheetUrl,
        title: lastBackup?.title ?? `Backup SIAKAD ${dataset.institution.displayName}`,
        updatedAt: new Date().toISOString(),
        tabCount: tabs.length,
        totalRows: synced.totalRows,
      };
      setLastBackup(meta);
      saveLastBackupMeta(meta);
      notify(
        'success',
        `Spreadsheet backup berhasil disinkronkan ulang (${tabs.length} tab, ${synced.totalRows} baris).`
      );
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Gagal memperbarui Spreadsheet backup.';
      setWorkspaceError(msg);
      notify('error', msg);
    } finally {
      setBusy(false);
    }
  };

  const handleExportStudentsToSheets = async () => {
    const token = googleAccessToken ?? getGoogleAccessToken();
    if (!token) {
      notify('error', 'Hubungkan akun Google terlebih dahulu.');
      return;
    }
    setBusy(true);
    setWorkspaceError(null);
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

      const created = await createGoogleSpreadsheetWithRows(token, {
        title: `Data Peserta Didik - ${dataset.institution.displayName}`,
        sheetTitle: 'Peserta Didik',
        rows: [header, ...rows],
      });
      setSpreadsheetIdInput(created.spreadsheetId);
      setLastBackup({
        spreadsheetId: created.spreadsheetId,
        spreadsheetUrl: created.spreadsheetUrl,
        title: `Data Peserta Didik - ${dataset.institution.displayName}`,
        updatedAt: new Date().toISOString(),
        tabCount: 1,
        totalRows: rows.length,
      });
      notify(
        'success',
        `Spreadsheet "${dataset.institution.displayName}" berhasil dibuat di Google Sheets.`
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal mengekspor ke Google Sheets.';
      setWorkspaceError(msg);
      notify('error', msg);
    } finally {
      setBusy(false);
    }
  };

  const handleReadSheet = async (preferredTab?: string) => {
    const token = googleAccessToken ?? getGoogleAccessToken();
    const targetId = spreadsheetIdInput.trim() || sheetPreview?.spreadsheetId || '';
    if (!token || !targetId) return;
    setBusy(true);
    setWorkspaceError(null);
    try {
      const data = await readGoogleSheetTabMetadataAndRows(
        token,
        targetId,
        preferredTab
      );
      setSheetPreview({
        spreadsheetId: targetId,
        title: data.title,
        sheetNames: data.sheetNames,
        activeSheetName: data.activeSheetName,
        rows: data.values.slice(0, 12),
      });
      notify('success', `Berhasil membaca tab "${data.activeSheetName}".`);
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
            Arsip otomatis PDF raport ke Google Drive serta backup otomatis seluruh data akademik ke Google Sheets.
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
            <p className="pl-3">└── BACKUP DATA (Spreadsheet Backup Lengkap)</p>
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

        {/* Google Sheets Automatic Backup Card */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <div className="flex items-center gap-2">
            <DatabaseBackup className="w-5 h-5 text-[#114B32]" />
            <h2 className="text-base font-bold text-slate-900">
              Backup Otomatis Data ke Google Sheets
            </h2>
          </div>
          <p className="text-xs text-slate-600">
            Membuat 1 file Google Spreadsheet otomatis berisi 12 tab lengkap (Identitas, Peserta Didik, Guru, Kelas, Mapel, Nilai, Pemberdayaan, Keterampilan, Absensi, Kokurikuler, Ekstrakurikuler, dan Catatan Wali Kelas) lalu menyimpannya ke folder <strong>BACKUP DATA</strong>.
          </p>

          <div className="space-y-2">
            <button
              type="button"
              disabled={!isConnected || busy}
              onClick={() => void handleCreateFullBackupSheet()}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-[#114B32] hover:bg-[#0b3523] text-white text-sm font-semibold rounded-lg disabled:opacity-50"
            >
              <DatabaseBackup className="w-4 h-4" />
              {busy ? 'Membuat Backup Spreadsheet...' : 'Buat Sheet Backup Lengkap Otomatis (12 Tab)'}
            </button>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <button
                type="button"
                disabled={!isConnected || busy || (!lastBackup && !spreadsheetIdInput.trim())}
                onClick={() => setConfirmOverwriteOpen(true)}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-900 text-xs font-semibold rounded-lg disabled:opacity-50"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Perbarui Sheet Backup
              </button>
              <button
                type="button"
                disabled={!isConnected || busy}
                onClick={() => void handleExportStudentsToSheets()}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-lg disabled:opacity-50"
              >
                <FileSpreadsheet className="w-3.5 h-3.5" />
                Export Siswa Saja (1 Tab)
              </button>
            </div>
          </div>

          {lastBackup && (
            <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs space-y-1.5">
              <p className="font-semibold text-[#114B32] [overflow-wrap:anywhere]">
                {lastBackup.title}
              </p>
              <p className="text-emerald-900">
                {lastBackup.tabCount} tab · {lastBackup.totalRows} baris data ·{' '}
                {new Date(lastBackup.updatedAt).toLocaleString('id-ID')}
              </p>
              <a
                href={lastBackup.spreadsheetUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-semibold text-[#114B32] underline"
              >
                Buka Spreadsheet di Google Sheets
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          )}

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
                className="flex-1 min-w-0 px-3 py-2 text-xs border border-slate-200 rounded-lg font-mono"
              />
              <button
                type="button"
                disabled={!isConnected || busy || !spreadsheetIdInput.trim()}
                onClick={() => void handleReadSheet()}
                className="px-3 py-2 text-xs font-semibold bg-slate-100 hover:bg-slate-200 rounded-lg disabled:opacity-50"
              >
                Baca Sheet
              </button>
            </div>
          </div>

          {sheetPreview && (
            <div className="border border-slate-200 rounded-lg p-3 text-xs space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-semibold text-slate-800">{sheetPreview.title}</p>
                {sheetPreview.sheetNames.length > 0 && (
                  <select
                    aria-label="Pilih tab spreadsheet"
                    value={sheetPreview.activeSheetName}
                    onChange={(e) => void handleReadSheet(e.target.value)}
                    className="px-2 py-1 text-xs border border-slate-200 rounded bg-white"
                  >
                    {sheetPreview.sheetNames.map((name) => (
                      <option key={name} value={name}>
                        Tab: {name}
                      </option>
                    ))}
                  </select>
                )}
              </div>
              <div className="overflow-x-auto max-h-44">
                <table className="w-full border-collapse">
                  <tbody>
                    {sheetPreview.rows.map((r, i) => (
                      <tr key={i} className="border-b border-slate-100">
                        {r.map((cell, ci) => (
                          <td key={ci} className="py-1 px-2 text-slate-700 whitespace-nowrap">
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
                        const token = googleAccessToken ?? getGoogleAccessToken();
                        if (!token) return;
                        const blob = await downloadDrivePdf(token, f.id);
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

      <ConfirmDialog
        open={confirmOverwriteOpen}
        title="Perbarui Spreadsheet Backup?"
        description={`Seluruh 12 tab data pada Spreadsheet "${
          lastBackup?.title || spreadsheetIdInput
        }" akan diperbarui sesuai data akademik terbaru saat ini.`}
        confirmLabel="Ya, Perbarui Backup"
        variant="primary"
        onConfirm={() => void handleConfirmSyncExistingBackup()}
        onCancel={() => setConfirmOverwriteOpen(false)}
      />
    </div>
  );
};
