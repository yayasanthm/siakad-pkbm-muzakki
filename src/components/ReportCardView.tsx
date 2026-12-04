import React, { useMemo, useState } from 'react';
import {
  Archive,
  CheckCircle2,
  CloudUpload,
  Download,
  FileArchive,
  Lock,
  Printer,
  RotateCcw,
} from 'lucide-react';
import { useAcademic } from '../context/AcademicContext';
import type { ReportCard, ReportCardStatus } from '../types/academic';
import {
  buildReportCardSnapshot,
  canTransitionReportStatus,
  formatReportPdfFilename,
} from '../utils/academicRules';
import {
  generateBatchReportZip,
  generateStudentReportPdfBlob,
  triggerBlobDownload,
} from '../utils/pdfGenerator';
import {
  ensurePkbmArchiveFolderTree,
  uploadPdfToDrive,
} from '../services/googleWorkspace';
import { ConfirmDialog } from './ConfirmDialog';

const STATUS_LABELS: Record<ReportCardStatus, string> = {
  draft: 'Draft',
  sedang_diperiksa: 'Sedang Diperiksa',
  perlu_revisi: 'Perlu Revisi',
  disetujui: 'Disetujui',
  final: 'Final (Terkunci)',
  diarsipkan: 'Diarsipkan',
};

function formatIndoDate(iso: string): string {
  if (!iso) return '19 Desember 2026';
  const months = [
    'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
    'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
  ];
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return `${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()}`;
}

export const ReportCardView: React.FC<{ mode?: 'print' | 'archive' }> = ({
  mode = 'print',
}) => {
  const {
    dataset,
    selectedAcademicYearId,
    updateDataset,
    persistRecord,
    googleAccessToken,
    notify,
    currentUser,
  } = useAcademic();

  const [programId, setProgramId] = useState('prog-b');
  const [classId, setClassId] = useState('cls-7');
  const [blackAndWhite, setBlackAndWhite] = useState(false);
  const [busyMessage, setBusyMessage] = useState<string | null>(null);
  const [reopenDialogOpen, setReopenDialogOpen] = useState(false);

  const studentsInClass = useMemo(
    () => dataset.students.filter((s) => s.classId === classId),
    [dataset.students, classId]
  );

  const [studentId, setStudentId] = useState(studentsInClass[0]?.id ?? '');
  const effectiveStudentId =
    studentsInClass.find((s) => s.id === studentId)?.id ??
    studentsInClass[0]?.id ??
    '';

  const existingRc = dataset.reportCards.find(
    (r) =>
      r.studentId === effectiveStudentId &&
      r.academicYearId === selectedAcademicYearId
  );

  const snapshot = useMemo(() => {
    if (existingRc?.locked && existingRc.snapshot) {
      return existingRc.snapshot;
    }
    if (!effectiveStudentId) return null;
    return buildReportCardSnapshot(
      dataset,
      effectiveStudentId,
      selectedAcademicYearId
    );
  }, [existingRc, dataset, effectiveStudentId, selectedAcademicYearId]);

  const role = currentUser?.role ?? 'guru';

  const handleStatusTransition = async (nextStatus: ReportCardStatus) => {
    if (!effectiveStudentId || !snapshot) return;
    const currentStatus: ReportCardStatus = existingRc?.status ?? 'draft';
    const check = canTransitionReportStatus(currentStatus, nextStatus, role);
    if (!check.allowed) {
      notify('error', check.reason ?? 'Aksi tidak diizinkan untuk peran Anda.');
      return;
    }

    const willLock = nextStatus === 'final' || nextStatus === 'diarsipkan';
    const frozenSnapshot =
      willLock ? buildReportCardSnapshot(dataset, effectiveStudentId, selectedAcademicYearId) : existingRc?.snapshot;

    const updatedRc: ReportCard = {
      id: existingRc?.id ?? `rc_${effectiveStudentId}_${selectedAcademicYearId}`,
      studentId: effectiveStudentId,
      classId,
      programId,
      academicYearId: selectedAcademicYearId,
      status: nextStatus,
      locked: willLock,
      snapshot: frozenSnapshot ?? undefined,
      driveFileId: existingRc?.driveFileId,
      driveWebViewLink: existingRc?.driveWebViewLink,
      publishedAt: willLock ? new Date().toISOString() : existingRc?.publishedAt,
      updatedAt: new Date().toISOString(),
    };

    await persistRecord('report_cards', updatedRc);
    updateDataset(
      (prev) => ({
        ...prev,
        reportCards: [
          ...prev.reportCards.filter((r) => r.id !== updatedRc.id),
          updatedRc,
        ],
      }),
      {
        action: `STATUS_RAPORT_${nextStatus.toUpperCase()}`,
        entityType: 'report_cards',
        entityId: updatedRc.id,
        detail: `Mengubah status raport ${snapshot.student.fullName} menjadi ${STATUS_LABELS[nextStatus]}.`,
      }
    );
    notify(
      'success',
      `Status raport ${snapshot.student.fullName} diubah ke ${STATUS_LABELS[nextStatus]}.`
    );
  };

  const handleReopenFinal = async () => {
    if (!existingRc || !snapshot) return;
    const reopened: ReportCard = {
      ...existingRc,
      status: 'perlu_revisi',
      locked: false,
      updatedAt: new Date().toISOString(),
    };
    await persistRecord('report_cards', reopened);
    updateDataset(
      (prev) => ({
        ...prev,
        reportCards: prev.reportCards.map((r) =>
          r.id === reopened.id ? reopened : r
        ),
      }),
      {
        action: 'BUKA_KUNCI_RAPORT_FINAL',
        entityType: 'report_cards',
        entityId: reopened.id,
        detail: `Membuka kembali kunci raport final ${snapshot.student.fullName} untuk revisi.`,
      }
    );
    setReopenDialogOpen(false);
    notify('info', 'Kunci raport final dibuka kembali untuk revisi (tercatat di audit log).');
  };

  const handleDownloadSinglePdf = async () => {
    if (!snapshot) return;
    setBusyMessage('Menyiapkan dokumen PDF A4...');
    try {
      const { blob, filename } = await generateStudentReportPdfBlob(snapshot, {
        blackAndWhite,
      });
      triggerBlobDownload(blob, filename);
      notify('success', `PDF ${filename} berhasil diunduh.`);
    } catch {
      notify('error', 'Gagal menghasilkan file PDF raport.');
    } finally {
      setBusyMessage(null);
    }
  };

  const handleDownloadZip = async (
    scope: 'class' | 'prog-a' | 'prog-b' | 'prog-c'
  ) => {
    const targetStudents =
      scope === 'class'
        ? studentsInClass
        : dataset.students.filter((s) => s.programId === scope);

    if (targetStudents.length === 0) {
      notify('error', 'Tidak ada peserta didik pada cakupan unduhan ini.');
      return;
    }

    setBusyMessage(`Membuat arsip ZIP (${targetStudents.length} raport PDF)...`);
    try {
      const snapshots = targetStudents
        .map((s) => {
          const rc = dataset.reportCards.find(
            (r) =>
              r.studentId === s.id &&
              r.academicYearId === selectedAcademicYearId
          );
          if (rc?.locked && rc.snapshot) return rc.snapshot;
          return buildReportCardSnapshot(dataset, s.id, selectedAcademicYearId);
        })
        .filter((x): x is NonNullable<typeof x> => Boolean(x));

      const activeAy = dataset.academicYears.find(
        (y) => y.id === selectedAcademicYearId
      );
      const label =
        scope === 'class'
          ? dataset.classes.find((c) => c.id === classId)?.name ?? classId
          : dataset.programs.find((p) => p.id === scope)?.name ?? scope;

      const zipName = `ARSIP_RAPOR_${label.replace(/\s+/g, '_').toUpperCase()}_${
        activeAy?.semester.toUpperCase() ?? 'GANJIL'
      }_${activeAy?.label.replace(/\//g, '-') ?? '2026-2027'}.zip`;

      const { blob, filename, count } = await generateBatchReportZip(
        snapshots,
        zipName,
        { blackAndWhite }
      );
      triggerBlobDownload(blob, filename);
      notify('success', `Berhasil mengunduh ${count} raport PDF dalam ${filename}.`);
    } catch {
      notify('error', 'Gagal membuat file arsip ZIP.');
    } finally {
      setBusyMessage(null);
    }
  };

  const handleArchiveToDrive = async () => {
    if (!snapshot) return;
    if (!googleAccessToken) {
      notify(
        'error',
        'Hubungkan akun Google melalui menu Login atau Integrasi Google untuk mengarsipkan ke Google Drive.'
      );
      return;
    }

    setBusyMessage('Mengunggah PDF ke folder arsip Google Drive...');
    try {
      const { folderId, pathSegments } = await ensurePkbmArchiveFolderTree(
        googleAccessToken,
        {
          academicYearLabel: snapshot.academicYear.label,
          semester: snapshot.academicYear.semester,
          programName: snapshot.program.name,
          className: snapshot.schoolClass.name,
        }
      );
      const { blob, filename } = await generateStudentReportPdfBlob(snapshot, {
        blackAndWhite,
      });
      const uploaded = await uploadPdfToDrive(googleAccessToken, {
        blob,
        filename,
        folderId,
      });

      const updatedRc: ReportCard = {
        id: existingRc?.id ?? `rc_${snapshot.student.id}_${selectedAcademicYearId}`,
        studentId: snapshot.student.id,
        classId: snapshot.schoolClass.id,
        programId: snapshot.program.id,
        academicYearId: selectedAcademicYearId,
        status: 'diarsipkan',
        locked: true,
        snapshot,
        driveFileId: uploaded.id,
        driveWebViewLink: uploaded.webViewLink,
        publishedAt: existingRc?.publishedAt ?? new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      await persistRecord('report_cards', updatedRc);
      updateDataset(
        (prev) => ({
          ...prev,
          reportCards: [
            ...prev.reportCards.filter((r) => r.id !== updatedRc.id),
            updatedRc,
          ],
        }),
        {
          action: 'ARSIP_GOOGLE_DRIVE',
          entityType: 'report_cards',
          entityId: updatedRc.id,
          detail: `Mengarsipkan ${filename} ke Google Drive (${pathSegments.join(' / ')}).`,
        }
      );

      notify('success', `Raport diarsipkan ke Google Drive: ${pathSegments.join(' / ')}`);
    } catch (err) {
      notify(
        'error',
        err instanceof Error ? err.message : 'Gagal mengarsipkan raport ke Google Drive.'
      );
    } finally {
      setBusyMessage(null);
    }
  };

  if (mode === 'archive') {
    const archivedOrFinal = dataset.reportCards.filter(
      (r) =>
        r.academicYearId === selectedAcademicYearId ||
        r.status === 'final' ||
        r.status === 'diarsipkan'
    );

    return (
      <div className="space-y-5">
        <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-xl font-bold text-slate-900">
              Arsip & Histori Raport Peserta Didik
            </h1>
            <p className="text-sm text-slate-600 mt-0.5">
              Snapshot raport final bersifat tetap; perubahan nilai di semester baru tidak menimpa arsip lama.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => void handleDownloadZip('prog-a')}
              className="px-3 py-2 text-xs font-medium bg-slate-100 hover:bg-slate-200 rounded-lg"
            >
              ZIP Paket A
            </button>
            <button
              type="button"
              onClick={() => void handleDownloadZip('prog-b')}
              className="px-3 py-2 text-xs font-medium bg-slate-100 hover:bg-slate-200 rounded-lg"
            >
              ZIP Paket B
            </button>
            <button
              type="button"
              onClick={() => void handleDownloadZip('prog-c')}
              className="px-3 py-2 text-xs font-medium bg-slate-100 hover:bg-slate-200 rounded-lg"
            >
              ZIP Paket C
            </button>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
              <tr>
                <th className="py-3 px-4">Peserta Didik</th>
                <th className="py-3 px-4">Program & Kelas</th>
                <th className="py-3 px-4">Periode</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {archivedOrFinal.map((rc) => {
                const stu = dataset.students.find((s) => s.id === rc.studentId);
                const prog = dataset.programs.find((p) => p.id === rc.programId);
                const cls = dataset.classes.find((c) => c.id === rc.classId);
                const ay = dataset.academicYears.find(
                  (y) => y.id === rc.academicYearId
                );
                if (!stu) return null;
                const snap =
                  rc.locked && rc.snapshot
                    ? rc.snapshot
                    : buildReportCardSnapshot(dataset, stu.id, rc.academicYearId);

                return (
                  <tr key={rc.id}>
                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-900">{stu.fullName}</div>
                      <div className="text-xs font-mono text-slate-500">NIS: {stu.nis}</div>
                    </td>
                    <td className="py-3 px-4 text-slate-700">
                      {prog?.name} · {cls?.name}
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600">
                      {ay?.label} ({ay?.semester})
                    </td>
                    <td className="py-3 px-4 text-xs font-semibold text-[#114B32]">
                      {STATUS_LABELS[rc.status]}
                    </td>
                    <td className="py-3 px-4 text-right space-x-2">
                      {snap && (
                        <button
                          type="button"
                          onClick={async () => {
                            const { blob, filename } = await generateStudentReportPdfBlob(snap);
                            triggerBlobDownload(blob, filename);
                          }}
                          className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium bg-slate-100 hover:bg-slate-200 rounded-lg"
                        >
                          <Download className="w-3.5 h-3.5" />
                          Unduh PDF
                        </button>
                      )}
                      {rc.driveWebViewLink && (
                        <a
                          href={rc.driveWebViewLink}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-[#114B32] bg-emerald-50 rounded-lg"
                        >
                          Lihat di Drive
                        </a>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Control Toolbar */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4 no-print">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <h1 className="text-xl font-bold text-slate-900">
              Cetak & Penerbitan Raport Resmi (A4 Portrait)
            </h1>
            <p className="text-sm text-slate-600 mt-0.5">
              Pratinjau identik dengan dokumen PDF hasil cetak. Setiap peserta didik memperoleh berkas PDF terpisah.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <label className="inline-flex items-center gap-2 px-3 py-2 text-xs font-medium bg-slate-100 rounded-lg cursor-pointer">
              <input
                type="checkbox"
                checked={blackAndWhite}
                onChange={(e) => setBlackAndWhite(e.target.checked)}
              />
              Versi Hitam Putih
            </label>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg"
            >
              <Printer className="w-4 h-4" />
              Cetak Langsung
            </button>
            <button
              type="button"
              onClick={() => void handleDownloadSinglePdf()}
              disabled={!snapshot || Boolean(busyMessage)}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#114B32] hover:bg-[#0b3523] rounded-lg disabled:opacity-50"
            >
              <Download className="w-4 h-4" />
              Download PDF Siswa
            </button>
            <button
              type="button"
              onClick={() => void handleDownloadZip('class')}
              disabled={Boolean(busyMessage)}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-800 bg-amber-50 hover:bg-amber-100 border border-amber-200 rounded-lg"
            >
              <FileArchive className="w-4 h-4 text-[#B8860B]" />
              ZIP Satu Kelas
            </button>
            <button
              type="button"
              onClick={() => void handleArchiveToDrive()}
              disabled={!snapshot || Boolean(busyMessage)}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#114B32] bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-lg"
            >
              <CloudUpload className="w-4 h-4" />
              Arsipkan ke Drive
            </button>
          </div>
        </div>

        {/* Selectors & Approval Pipeline */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-2 border-t border-slate-100">
          <select
            value={programId}
            onChange={(e) => {
              const pId = e.target.value;
              setProgramId(pId);
              const firstCls = dataset.classes.find((c) => c.programId === pId);
              if (firstCls) setClassId(firstCls.id);
            }}
            aria-label="Program Raport"
            className="px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
          >
            {dataset.programs.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} ({p.equivalentLevel})
              </option>
            ))}
          </select>
          <select
            value={classId}
            onChange={(e) => setClassId(e.target.value)}
            aria-label="Kelas Raport"
            className="px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
          >
            {dataset.classes
              .filter((c) => c.programId === programId)
              .map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.phase})
                </option>
              ))}
          </select>
          <select
            value={effectiveStudentId}
            onChange={(e) => setStudentId(e.target.value)}
            aria-label="Pilih Peserta Didik"
            className="px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
          >
            {studentsInClass.map((s) => (
              <option key={s.id} value={s.id}>
                {s.fullName} (NIS: {s.nis})
              </option>
            ))}
          </select>
        </div>

        {snapshot && (
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100 text-xs">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-slate-700 min-w-0 max-w-full">
              <span className="font-semibold">Status Raport:</span>
              <span className="font-bold text-[#114B32]">
                {STATUS_LABELS[existingRc?.status ?? 'draft']}
              </span>
              {existingRc?.locked && (
                <span className="inline-flex items-center gap-1 text-amber-800 font-medium">
                  <Lock className="w-3.5 h-3.5" /> Snapshot Final Terkunci
                </span>
              )}
              <span className="text-slate-400 hidden sm:inline">·</span>
              <span className="font-mono text-[11px] text-slate-500 break-all">
                {formatReportPdfFilename({
                  studentName: snapshot.student.fullName,
                  programName: snapshot.program.name,
                  className: snapshot.schoolClass.name,
                  semester: snapshot.academicYear.semester,
                  academicYearLabel: snapshot.academicYear.label,
                })}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {!existingRc?.locked ? (
                <>
                  <button
                    type="button"
                    onClick={() => void handleStatusTransition('sedang_diperiksa')}
                    className="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-md font-medium"
                  >
                    Ajukan Pemeriksaan
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleStatusTransition('perlu_revisi')}
                    className="px-2.5 py-1.5 bg-amber-50 hover:bg-amber-100 text-amber-800 rounded-md font-medium"
                  >
                    Perlu Revisi
                  </button>
                  {(role === 'admin' || role === 'kepala_pkbm') && (
                    <>
                      <button
                        type="button"
                        onClick={() => void handleStatusTransition('disetujui')}
                        className="px-2.5 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-[#114B32] rounded-md font-semibold"
                      >
                        Setujui Kepala PKBM
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleStatusTransition('final')}
                        className="inline-flex items-center gap-1 px-3 py-1.5 bg-[#114B32] hover:bg-[#0b3523] text-white rounded-md font-semibold"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Terbitkan Final & Kunci
                      </button>
                    </>
                  )}
                </>
              ) : (
                (role === 'admin' || role === 'kepala_pkbm') && (
                  <button
                    type="button"
                    onClick={() => setReopenDialogOpen(true)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 bg-red-50 hover:bg-red-100 text-red-800 rounded-md font-semibold"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Buka Kunci untuk Revisi
                  </button>
                )
              )}
              <button
                type="button"
                onClick={() => void handleDownloadZip('prog-a')}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-md"
              >
                <Archive className="w-3.5 h-3.5" /> ZIP Paket A
              </button>
              <button
                type="button"
                onClick={() => void handleDownloadZip('prog-b')}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-md"
              >
                <Archive className="w-3.5 h-3.5" /> ZIP Paket B
              </button>
              <button
                type="button"
                onClick={() => void handleDownloadZip('prog-c')}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-md"
              >
                <Archive className="w-3.5 h-3.5" /> ZIP Paket C
              </button>
            </div>
          </div>
        )}

        {busyMessage && (
          <div className="text-xs font-medium text-[#114B32] bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2">
            {busyMessage}
          </div>
        )}
      </div>

      {/* Formal A4 Portrait Document Preview */}
      {!snapshot ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center text-slate-500">
          Pilih kelas yang memiliki peserta didik untuk melihat pratinjau raport.
        </div>
      ) : (
        <div
          className={`space-y-6 overflow-x-auto pb-8 ${
            blackAndWhite ? 'a4-bw-mode' : ''
          }`}
          data-testid="a4-report-preview"
        >
          {/* HALAMAN 1: IDENTITAS PESERTA DIDIK */}
          <div className="a4-sheet border border-slate-300 shadow-sm flex flex-col justify-between">
            <div>
              {/* Header Resmi Raport */}
              <div className="flex items-center gap-4 border-b-2 border-black pb-3">
                <div className="w-20 h-20 bg-white flex items-center justify-center shrink-0">
                  <img
                    src={snapshot.institution.logoPath}
                    alt={`Logo ${snapshot.institution.displayName}`}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-contain"
                  />
                </div>
                <div className="flex-1 text-center">
                  <p className="text-xs font-bold tracking-wide text-black">
                    PUSAT KEGIATAN BELAJAR MASYARAKAT
                  </p>
                  <p className="text-lg font-bold text-[#114B32] leading-tight">
                    {snapshot.institution.displayName}
                  </p>
                  <p className="text-[11px] text-black mt-0.5 leading-snug">
                    {snapshot.institution.address}
                  </p>
                  <p className="text-[11px] text-black">
                    HP. {snapshot.institution.phone}
                    {snapshot.institution.npsn
                      ? ` | NPSN: ${snapshot.institution.npsn}`
                      : ''}
                    {snapshot.institution.email
                      ? ` | Email: ${snapshot.institution.email}`
                      : ''}
                  </p>
                </div>
              </div>

              <div className="text-center my-6 space-y-1">
                <h2 className="text-base font-bold uppercase text-black">
                  RAPOR PESERTA DIDIK
                </h2>
                <p className="text-sm font-bold uppercase text-black">
                  PROGRAM PENDIDIKAN KESETARAAN {snapshot.program.name} (
                  {snapshot.program.equivalentLevel})
                </p>
                <p className="text-xs text-black">
                  Tahun Pelajaran: {snapshot.academicYear.label} | Semester:{' '}
                  {snapshot.academicYear.semester}
                </p>
              </div>

              <h3 className="text-sm font-bold text-[#114B32] mb-3 uppercase">
                Identitas Peserta Didik
              </h3>
              <table className="w-full text-[13px] text-black border-collapse">
                <tbody>
                  {[
                    ['1.', 'Nama Lengkap Peserta Didik', snapshot.student.fullName],
                    ['2.', 'Nomor Induk Siswa (NIS)', snapshot.student.nis],
                    ['3.', 'Nomor Induk Siswa Nasional (NISN)', snapshot.student.nisn],
                    [
                      '4.',
                      'Tempat, Tanggal Lahir',
                      `${snapshot.student.birthPlace || '-'}, ${
                        snapshot.student.birthDate
                          ? formatIndoDate(snapshot.student.birthDate)
                          : '-'
                      }`,
                    ],
                    [
                      '5.',
                      'Jenis Kelamin',
                      snapshot.student.gender === 'L' ? 'Laki-laki' : 'Perempuan',
                    ],
                    ['6.', 'Agama', snapshot.student.religion || '-'],
                    ['7.', 'Alamat Peserta Didik', snapshot.student.address || '-'],
                    [
                      '8.',
                      'Program Pendidikan',
                      `${snapshot.program.name} (${snapshot.program.equivalentLevel})`,
                    ],
                    ['9.', 'Kelas / Tingkatan', snapshot.schoolClass.name],
                    ...(snapshot.institution.showPhaseOnReport
                      ? [
                          [
                            '10.',
                            'Fase Pembelajaran',
                            snapshot.student.phase || snapshot.schoolClass.phase,
                          ],
                          ['11.', 'Tahun Pelajaran', snapshot.academicYear.label],
                          ['12.', 'Semester', snapshot.academicYear.semester],
                        ]
                      : [
                          ['10.', 'Tahun Pelajaran', snapshot.academicYear.label],
                          ['11.', 'Semester', snapshot.academicYear.semester],
                        ]),
                  ].map(([no, label, value]) => (
                    <tr key={label}>
                      <td className="py-1.5 w-8 align-top">{no}</td>
                      <td className="py-1.5 w-64 font-bold align-top">{label}</td>
                      <td className="py-1.5 align-top">: {value}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="pt-10">
              <div className="grid grid-cols-2 gap-8 text-[12px] text-black">
                <div>
                  <p>Mengetahui,</p>
                  <p>Orang Tua / Wali Peserta Didik</p>
                  <div className="h-16" />
                  <p>( ........................................... )</p>
                </div>
                <div className="pl-10">
                  <p>
                    {snapshot.institution.reportPlace},{' '}
                    {formatIndoDate(snapshot.institution.reportIssueDate)}
                  </p>
                  <p>Kepala PKBM,</p>
                  <div className="h-16" />
                  <p className="font-bold underline">
                    {snapshot.institution.principalName}
                  </p>
                </div>
              </div>
              <div className="border-t border-slate-300 mt-4 pt-2 flex justify-between text-[10px] text-slate-600 italic">
                <span>
                  Rapor Peserta Didik — {snapshot.institution.displayName} |{' '}
                  {snapshot.student.fullName}
                </span>
                <span>Halaman 1</span>
              </div>
            </div>
          </div>

          {/* HALAMAN 2: CAPAIAN HASIL BELAJAR, PEMBERDAYAAN, KETERAMPILAN, KOKURIKULER, KEHADIRAN & PENGESAHAN */}
          <div className="a4-sheet border border-slate-300 shadow-sm page-break-before flex flex-col justify-between space-y-5">
            <div className="space-y-5">
              {/* Compact Consistent Header */}
              <div className="flex items-center justify-between border-b border-black pb-2 text-[11px] text-black">
                <div className="flex items-center gap-2.5">
                  <img
                    src={snapshot.institution.logoPath}
                    alt={snapshot.institution.displayName}
                    referrerPolicy="no-referrer"
                    className="w-9 h-9 object-contain bg-white"
                  />
                  <div>
                    <p className="font-bold text-[#114B32]">
                      {snapshot.institution.displayName}
                    </p>
                    <p>
                      Nama: {snapshot.student.fullName} | NIS/NISN:{' '}
                      {snapshot.student.nis} / {snapshot.student.nisn}
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="font-bold">
                    {snapshot.program.name} — {snapshot.schoolClass.name}
                  </p>
                  <p>
                    {snapshot.academicYear.semester} {snapshot.academicYear.label}
                  </p>
                </div>
              </div>

              {/* A. Hasil Belajar */}
              <div className="avoid-break">
                <h3 className="text-xs font-bold uppercase text-[#114B32] mb-1.5">
                  A. Capaian Hasil Belajar
                </h3>
                <table className="w-full border-collapse border border-slate-700 text-[11px] text-black">
                  <thead>
                    <tr className="bg-emerald-50 text-center font-bold">
                      <th className="border border-slate-700 p-1.5 w-8">No</th>
                      <th className="border border-slate-700 p-1.5 w-44 text-left">
                        Mata Pelajaran
                      </th>
                      {snapshot.useNumericScore && (
                        <th className="border border-slate-700 p-1.5 w-14">Nilai</th>
                      )}
                      {snapshot.usePredicate && (
                        <th className="border border-slate-700 p-1.5 w-16">Predikat</th>
                      )}
                      <th className="border border-slate-700 p-1.5 text-left">
                        Deskripsi Capaian
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {snapshot.grades.map((g, idx) => (
                      <tr key={g.subjectCode} className="align-top">
                        <td className="border border-slate-700 p-1.5 text-center tabular-nums">
                          {idx + 1}
                        </td>
                        <td className="border border-slate-700 p-1.5 font-medium">
                          {g.subjectName}
                          {snapshot.institution.showSkkOnReport && (
                            <span className="block text-[10px] text-slate-600">
                              ({g.skk} SKK)
                            </span>
                          )}
                        </td>
                        {snapshot.useNumericScore && (
                          <td className="border border-slate-700 p-1.5 text-center font-bold tabular-nums">
                            {g.finalScore > 0 ? g.finalScore : '-'}
                          </td>
                        )}
                        {snapshot.usePredicate && (
                          <td className="border border-slate-700 p-1.5 text-center font-bold">
                            {g.predicate}
                          </td>
                        )}
                        <td className="border border-slate-700 p-1.5 leading-snug">
                          {g.competencyDescription}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* B. Pemberdayaan */}
              <div className="avoid-break">
                <h3 className="text-xs font-bold uppercase text-[#114B32] mb-1.5">
                  B. Pemberdayaan
                </h3>
                <table className="w-full border-collapse border border-slate-700 text-[11px] text-black">
                  <thead>
                    <tr className="bg-emerald-50 font-bold">
                      <th className="border border-slate-700 p-1.5 w-8">No</th>
                      <th className="border border-slate-700 p-1.5 text-left">
                        Nama Kegiatan
                      </th>
                      <th className="border border-slate-700 p-1.5 text-left">
                        Aspek yang Dinilai
                      </th>
                      <th className="border border-slate-700 p-1.5 w-24">Hasil</th>
                      <th className="border border-slate-700 p-1.5 text-left">
                        Deskripsi Perkembangan
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {snapshot.empowerments.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="border border-slate-700 p-2 text-center">
                          Belum ada data pemberdayaan pada semester ini.
                        </td>
                      </tr>
                    ) : (
                      snapshot.empowerments.map((emp, idx) => (
                        <tr key={emp.id} className="align-top">
                          <td className="border border-slate-700 p-1.5 text-center">
                            {idx + 1}
                          </td>
                          <td className="border border-slate-700 p-1.5">
                            {emp.activityName}
                          </td>
                          <td className="border border-slate-700 p-1.5">{emp.aspect}</td>
                          <td className="border border-slate-700 p-1.5 text-center font-semibold">
                            {emp.scoreOrPredicate}
                          </td>
                          <td className="border border-slate-700 p-1.5">
                            {emp.developmentDescription}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              {/* C. Keterampilan */}
              <div className="avoid-break">
                <h3 className="text-xs font-bold uppercase text-[#114B32] mb-1.5">
                  C. Keterampilan
                </h3>
                <table className="w-full border-collapse border border-slate-700 text-[11px] text-black">
                  <thead>
                    <tr className="bg-emerald-50 font-bold">
                      <th className="border border-slate-700 p-1.5 w-8">No</th>
                      <th className="border border-slate-700 p-1.5 text-left">
                        Jenis Keterampilan
                      </th>
                      <th className="border border-slate-700 p-1.5 text-left">
                        Hasil Praktik
                      </th>
                      <th className="border border-slate-700 p-1.5 w-24">Predikat</th>
                      <th className="border border-slate-700 p-1.5 text-left">
                        Deskripsi Kompetensi
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {snapshot.skills.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="border border-slate-700 p-2 text-center">
                          Belum ada data keterampilan pada semester ini.
                        </td>
                      </tr>
                    ) : (
                      snapshot.skills.map((sk, idx) => (
                        <tr key={sk.id} className="align-top">
                          <td className="border border-slate-700 p-1.5 text-center">
                            {idx + 1}
                          </td>
                          <td className="border border-slate-700 p-1.5">
                            {sk.skillName}
                          </td>
                          <td className="border border-slate-700 p-1.5 tabular-nums">
                            Praktik: {sk.practiceScore} / Proyek: {sk.projectScore}
                          </td>
                          <td className="border border-slate-700 p-1.5 text-center font-semibold">
                            {sk.predicate}
                          </td>
                          <td className="border border-slate-700 p-1.5">
                            {sk.competencyDescription}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              {/* D. Kokurikuler */}
              <div className="avoid-break">
                <h3 className="text-xs font-bold uppercase text-[#114B32] mb-1.5">
                  D. Kegiatan Kokurikuler
                </h3>
                <table className="w-full border-collapse border border-slate-700 text-[11px] text-black">
                  <thead>
                    <tr className="bg-emerald-50 font-bold">
                      <th className="border border-slate-700 p-1.5 w-8">No</th>
                      <th className="border border-slate-700 p-1.5 text-left">
                        Tema / Kegiatan
                      </th>
                      <th className="border border-slate-700 p-1.5 text-left">
                        Tujuan & Pengalaman Belajar
                      </th>
                      <th className="border border-slate-700 p-1.5 text-left">
                        Capaian Peserta Didik
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {snapshot.cocurriculars.map((c, idx) => (
                      <tr key={c.id} className="align-top">
                        <td className="border border-slate-700 p-1.5 text-center">
                          {idx + 1}
                        </td>
                        <td className="border border-slate-700 p-1.5">
                          {c.activityName} ({c.period})
                        </td>
                        <td className="border border-slate-700 p-1.5">
                          {c.themeOrObjective}. {c.description}
                        </td>
                        <td className="border border-slate-700 p-1.5">{c.outcome}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* E. Ekstrakurikuler (Opsional) */}
              {snapshot.institution.showExtracurricularOnReport &&
                snapshot.extracurriculars.length > 0 && (
                  <div className="avoid-break">
                    <h3 className="text-xs font-bold uppercase text-[#114B32] mb-1.5">
                      E. Ekstrakurikuler
                    </h3>
                    <table className="w-full border-collapse border border-slate-700 text-[11px] text-black">
                      <thead>
                        <tr className="bg-emerald-50 font-bold">
                          <th className="border border-slate-700 p-1.5 w-8">No</th>
                          <th className="border border-slate-700 p-1.5 text-left">
                            Nama Kegiatan
                          </th>
                          <th className="border border-slate-700 p-1.5 w-24">Hasil</th>
                          <th className="border border-slate-700 p-1.5 text-left">
                            Keterangan
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {snapshot.extracurriculars.map((ex, idx) => (
                          <tr key={ex.id}>
                            <td className="border border-slate-700 p-1.5 text-center">
                              {idx + 1}
                            </td>
                            <td className="border border-slate-700 p-1.5">
                              {ex.activityName}
                            </td>
                            <td className="border border-slate-700 p-1.5 text-center">
                              {ex.predicate}
                            </td>
                            <td className="border border-slate-700 p-1.5">{ex.notes}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

              {/* Rekap Kehadiran & Catatan Wali Kelas */}
              <div className="grid grid-cols-12 gap-4 avoid-break">
                <div className="col-span-5">
                  <h3 className="text-xs font-bold uppercase text-[#114B32] mb-1.5">
                    Rekap Kehadiran
                  </h3>
                  <table className="w-full border-collapse border border-slate-700 text-[11px] text-black">
                    <tbody>
                      <tr>
                        <td className="border border-slate-700 p-1.5">Sakit</td>
                        <td className="border border-slate-700 p-1.5 text-center tabular-nums">
                          {snapshot.attendance.sickDays} hari
                        </td>
                      </tr>
                      <tr>
                        <td className="border border-slate-700 p-1.5">Izin</td>
                        <td className="border border-slate-700 p-1.5 text-center tabular-nums">
                          {snapshot.attendance.excusedDays} hari
                        </td>
                      </tr>
                      <tr>
                        <td className="border border-slate-700 p-1.5">
                          Tanpa Keterangan
                        </td>
                        <td className="border border-slate-700 p-1.5 text-center tabular-nums">
                          {snapshot.attendance.unexcusedDays} hari
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                <div className="col-span-7">
                  <h3 className="text-xs font-bold uppercase text-[#114B32] mb-1.5">
                    Catatan Wali Kelas
                  </h3>
                  <div className="border border-slate-700 p-2 text-[11px] text-black min-h-[78px] leading-snug">
                    {snapshot.homeroomNote ? (
                      <>
                        <p>{snapshot.homeroomNote.developmentSummary}</p>
                        {snapshot.homeroomNote.nextSemesterAdvice && (
                          <p className="mt-1">
                            <strong>Saran:</strong>{' '}
                            {snapshot.homeroomNote.nextSemesterAdvice}
                          </p>
                        )}
                      </>
                    ) : (
                      <p>Belum ada catatan wali kelas.</p>
                    )}
                  </div>
                </div>
              </div>

              {/* Keputusan Kenaikan Kelas (Hanya Semester Genap & sudah disahkan) */}
              {snapshot.academicYear.semester === 'Genap' &&
                snapshot.promotionDecision?.approvedByPrincipal && (
                  <div className="avoid-break border border-slate-700 p-2.5 text-[11px] text-black">
                    <p className="font-bold text-[#114B32] uppercase mb-1">
                      Keputusan Kenaikan Kelas / Kelulusan
                    </p>
                    <p>
                      Berdasarkan pencapaian kompetensi dan pertimbangan dewan tutor,
                      peserta didik dinyatakan:{' '}
                      <strong>
                        {snapshot.promotionDecision.decision.toUpperCase()}
                      </strong>{' '}
                      ({snapshot.promotionDecision.targetClassLabel}).
                    </p>
                  </div>
                )}
            </div>

            {/* Pengesahan */}
            <div className="avoid-break pt-4">
              <div className="grid grid-cols-2 gap-8 text-[12px] text-black">
                <div className="pl-4">
                  <p>&nbsp;</p>
                  <p>Wali Kelas,</p>
                  <div className="h-16" />
                  <p className="font-bold underline">
                    {snapshot.homeroomTeacherName}
                  </p>
                </div>
                <div className="pl-8 relative">
                  <p>
                    {snapshot.institution.reportPlace},{' '}
                    {formatIndoDate(snapshot.institution.reportIssueDate)}
                  </p>
                  <p>Kepala PKBM,</p>
                  <div className="h-16 flex items-center gap-3 my-1">
                    {snapshot.institution.stampDataUrl && (
                      <img
                        src={snapshot.institution.stampDataUrl}
                        alt="Stempel Lembaga"
                        className="h-14 w-14 object-contain"
                      />
                    )}
                    {snapshot.institution.principalSignatureDataUrl && (
                      <img
                        src={snapshot.institution.principalSignatureDataUrl}
                        alt="Tanda Tangan Kepala PKBM"
                        className="h-12 object-contain"
                      />
                    )}
                  </div>
                  <p className="font-bold underline">
                    {snapshot.institution.principalName}
                  </p>
                </div>
              </div>

              <div className="border-t border-slate-300 mt-4 pt-2 flex justify-between text-[10px] text-slate-600 italic">
                <span>
                  Rapor Peserta Didik — {snapshot.institution.displayName} |{' '}
                  {snapshot.student.fullName}
                </span>
                <span>Halaman 2</span>
              </div>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={reopenDialogOpen}
        title="Buka Kunci Raport Final?"
        description={`Membuka kunci raport ${snapshot?.student.fullName ?? ''} akan mengizinkan revisi nilai atau deskripsi dan tercatat dalam Audit Log lembaga.`}
        confirmLabel="Buka Kunci Revisi"
        onConfirm={() => void handleReopenFinal()}
        onCancel={() => setReopenDialogOpen(false)}
      />
    </div>
  );
};
