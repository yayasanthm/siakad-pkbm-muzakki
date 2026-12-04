import React, { useMemo, useState } from 'react';
import { CheckCircle2, ShieldAlert } from 'lucide-react';
import { useAcademic } from '../context/AcademicContext';
import type { PromotionDecision, PromotionDecisionType } from '../types/academic';
import { ConfirmDialog } from './ConfirmDialog';

export const PromotionView: React.FC = () => {
  const {
    dataset,
    selectedAcademicYearId,
    updateDataset,
    persistRecord,
    notify,
    currentUser,
  } = useAcademic();

  const [classId, setClassId] = useState('cls-7');
  const [bulkConfirmOpen, setBulkConfirmOpen] = useState(false);

  const canApprovePrincipal =
    currentUser?.role === 'admin' || currentUser?.role === 'kepala_pkbm';

  const activeAy = dataset.academicYears.find(
    (y) => y.id === selectedAcademicYearId
  );

  const students = useMemo(
    () => dataset.students.filter((s) => s.classId === classId),
    [dataset.students, classId]
  );

  const selectedClass = dataset.classes.find((c) => c.id === classId);
  const nextClass = dataset.classes.find(
    (c) =>
      selectedClass &&
      c.programId === selectedClass.programId &&
      c.gradeLevel === selectedClass.gradeLevel + 1
  );

  const defaultTargetLabel = nextClass
    ? `Naik ke ${nextClass.name}`
    : selectedClass?.gradeLevel === 6 ||
      selectedClass?.gradeLevel === 9 ||
      selectedClass?.gradeLevel === 12
    ? 'Lulus Satuan Pendidikan'
    : 'Kelas Berikutnya';

  const getDecision = (studentId: string): PromotionDecision => {
    const existing = dataset.promotionDecisions.find(
      (p) => p.studentId === studentId && p.academicYearId === selectedAcademicYearId
    );
    return (
      existing ?? {
        id: `prom_${studentId}_${selectedAcademicYearId}`,
        studentId,
        academicYearId: selectedAcademicYearId,
        recommendation: 'Layak dipertimbangkan naik kelas berdasarkan evaluasi holistik.',
        decision: nextClass ? 'Naik Kelas' : 'Lulus',
        targetClassLabel: defaultTargetLabel,
        approvedByPrincipal: false,
      }
    );
  };

  const saveDecision = async (dec: PromotionDecision) => {
    await persistRecord('promotion_decisions', dec);
    updateDataset(
      (prev) => ({
        ...prev,
        promotionDecisions: [
          ...prev.promotionDecisions.filter((p) => p.id !== dec.id),
          dec,
        ],
      }),
      {
        action: 'KEPUTUSAN_KENAIKAN_KELAS',
        entityType: 'promotion_decisions',
        entityId: dec.id,
        detail: `Menetapkan status "${dec.decision}" (Disahkan Kepala PKBM: ${dec.approvedByPrincipal ? 'Ya' : 'Belum'}).`,
      }
    );
    notify('success', 'Keputusan kenaikan kelas diperbarui.');
  };

  const handleBulkApproveAndPromote = async () => {
    const updatedDecisions: PromotionDecision[] = [];
    const updatedStudents = [...dataset.students];

    for (const stu of students) {
      const dec = getDecision(stu.id);
      const approvedDec: PromotionDecision = {
        ...dec,
        approvedByPrincipal: true,
        approvedAt: new Date().toISOString(),
      };
      updatedDecisions.push(approvedDec);
      await persistRecord('promotion_decisions', approvedDec);

      if (approvedDec.decision === 'Naik Kelas' && nextClass) {
        const idx = updatedStudents.findIndex((s) => s.id === stu.id);
        if (idx >= 0) {
          const moved = {
            ...updatedStudents[idx],
            classId: nextClass.id,
            phase: nextClass.phase,
          };
          updatedStudents[idx] = moved;
          await persistRecord('students', moved);
        }
      } else if (approvedDec.decision === 'Lulus') {
        const idx = updatedStudents.findIndex((s) => s.id === stu.id);
        if (idx >= 0) {
          const graduated = { ...updatedStudents[idx], status: 'Lulus' as const };
          updatedStudents[idx] = graduated;
          await persistRecord('students', graduated);
        }
      }
    }

    updateDataset(
      (prev) => ({
        ...prev,
        students: updatedStudents,
        promotionDecisions: [
          ...prev.promotionDecisions.filter(
            (p) => !updatedDecisions.some((u) => u.id === p.id)
          ),
          ...updatedDecisions,
        ],
      }),
      {
        action: 'PENGESAHAN_KENAIKAN_MASSAL',
        entityType: 'promotion_decisions',
        entityId: classId,
        detail: `Pengesahan massal kenaikan kelas untuk ${students.length} siswa di ${selectedClass?.name ?? classId}.`,
      }
    );

    setBulkConfirmOpen(false);
    notify('success', 'Keputusan kenaikan kelas massal berhasil disahkan.');
  };

  return (
    <div className="space-y-5">
      <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900">
            Kenaikan Kelas & Kelulusan
          </h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Keputusan kenaikan kelas mempertimbangkan nilai, kehadiran, catatan wali kelas, serta wajib disahkan Kepala PKBM ({dataset.institution.principalName}).
          </p>
        </div>

        {canApprovePrincipal && students.length > 0 && (
          <button
            type="button"
            onClick={() => setBulkConfirmOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#114B32] hover:bg-[#0b3523] text-white text-xs font-semibold rounded-lg whitespace-nowrap"
          >
            <CheckCircle2 className="w-4 h-4" />
            Sahkan & Proses Kenaikan Massal
          </button>
        )}
      </div>

      {activeAy?.semester === 'Ganjil' && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-start gap-3 text-xs text-amber-900">
          <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
          <p>
            Periode aktif saat ini adalah <strong>Semester Ganjil</strong>. Sesuai ketentuan administrasi, blok Keputusan Kenaikan Kelas hanya akan dicetak pada raport <strong>Semester Genap</strong> setelah disahkan oleh Kepala PKBM.
          </p>
        </div>
      )}

      <div className="bg-white border border-slate-200 rounded-xl p-4">
        <label className="block text-xs font-medium text-slate-600 mb-1">
          Pilih Kelas
        </label>
        <select
          value={classId}
          onChange={(e) => setClassId(e.target.value)}
          className="w-full max-w-sm px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
        >
          {dataset.classes.map((c) => {
            const p = dataset.programs.find((pr) => pr.id === c.programId);
            return (
              <option key={c.id} value={c.id}>
                {p?.name} · {c.name} ({c.phase})
              </option>
            );
          })}
        </select>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 border-b border-slate-200 font-semibold text-slate-600">
              <tr>
                <th className="py-3 px-4">Peserta Didik</th>
                <th className="py-3 px-3 text-center">Rata-rata Nilai</th>
                <th className="py-3 px-3 text-center">Tanpa Ket.</th>
                <th className="py-3 px-4">Rekomendasi Wali Kelas</th>
                <th className="py-3 px-4">Keputusan Lembaga</th>
                <th className="py-3 px-4">Pengesahan Kepala PKBM</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {students.map((stu) => {
                const stuGrades = dataset.grades.filter(
                  (g) =>
                    g.studentId === stu.id &&
                    g.academicYearId === selectedAcademicYearId
                );
                const avg =
                  stuGrades.length > 0
                    ? Math.round(
                        (stuGrades.reduce((acc, g) => acc + g.finalScore, 0) /
                          stuGrades.length) *
                          10
                      ) / 10
                    : 0;
                const att = dataset.attendance.find(
                  (a) =>
                    a.studentId === stu.id &&
                    a.academicYearId === selectedAcademicYearId
                );
                const dec = getDecision(stu.id);

                return (
                  <tr key={stu.id} className="align-top">
                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-900">{stu.fullName}</div>
                      <div className="font-mono text-slate-500">NIS: {stu.nis}</div>
                    </td>
                    <td className="py-3 px-3 text-center font-bold tabular-nums text-slate-800">
                      {avg}
                    </td>
                    <td className="py-3 px-3 text-center tabular-nums">
                      {att?.unexcusedDays ?? 0} hari
                    </td>
                    <td className="py-3 px-4">
                      <input
                        type="text"
                        value={dec.recommendation}
                        onChange={(e) =>
                          void saveDecision({ ...dec, recommendation: e.target.value })
                        }
                        className="w-full px-2.5 py-1.5 border border-slate-200 rounded-md"
                      />
                    </td>
                    <td className="py-3 px-4">
                      <select
                        value={dec.decision}
                        onChange={(e) =>
                          void saveDecision({
                            ...dec,
                            decision: e.target.value as PromotionDecisionType,
                          })
                        }
                        className="px-2.5 py-1.5 border border-slate-200 rounded-md bg-white"
                      >
                        <option value="Naik Kelas">Naik Kelas</option>
                        <option value="Belum Naik Kelas">Belum Naik Kelas</option>
                        <option value="Lulus">Lulus</option>
                        <option value="Keputusan Lembaga Lainnya">
                          Keputusan Lembaga Lainnya
                        </option>
                      </select>
                    </td>
                    <td className="py-3 px-4">
                      {canApprovePrincipal ? (
                        <button
                          type="button"
                          onClick={() =>
                            void saveDecision({
                              ...dec,
                              approvedByPrincipal: !dec.approvedByPrincipal,
                              approvedAt: !dec.approvedByPrincipal
                                ? new Date().toISOString()
                                : undefined,
                            })
                          }
                          className={`px-3 py-1.5 rounded-md font-semibold ${
                            dec.approvedByPrincipal
                              ? 'bg-emerald-50 text-[#114B32] border border-emerald-200'
                              : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                          }`}
                        >
                          {dec.approvedByPrincipal ? 'Disahkan' : 'Sahkan'}
                        </button>
                      ) : (
                        <span className="text-slate-600">
                          {dec.approvedByPrincipal ? 'Disahkan Kepala PKBM' : 'Menunggu Pengesahan'}
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <ConfirmDialog
        open={bulkConfirmOpen}
        title="Sahkan Kenaikan Kelas Massal?"
        description={`Tindakan ini akan mengesahkan keputusan kenaikan kelas bagi ${students.length} peserta didik di ${selectedClass?.name ?? ''} atas persetujuan Kepala PKBM (${dataset.institution.principalName}).`}
        confirmLabel="Sahkan Sekarang"
        variant="primary"
        onConfirm={() => void handleBulkApproveAndPromote()}
        onCancel={() => setBulkConfirmOpen(false)}
      />
    </div>
  );
};
