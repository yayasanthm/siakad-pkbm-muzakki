import React, { useMemo, useState } from 'react';
import { Plus, Save, Trash2 } from 'lucide-react';
import { useAcademic } from '../context/AcademicContext';
import type {
  AttendanceRecord,
  CocurricularActivity,
  ExtracurricularAssessment,
  HomeroomNote,
} from '../types/academic';

export const AttendanceView: React.FC = () => {
  const {
    dataset,
    selectedAcademicYearId,
    updateDataset,
    persistRecord,
    notify,
  } = useAcademic();

  const [classId, setClassId] = useState('cls-7');
  const students = useMemo(
    () => dataset.students.filter((s) => s.classId === classId),
    [dataset.students, classId]
  );

  const [drafts, setDrafts] = useState<
    Record<string, { sickDays: number; excusedDays: number; unexcusedDays: number }>
  >({});

  const getAttendance = (studentId: string) => {
    const existing = dataset.attendance.find(
      (a) => a.studentId === studentId && a.academicYearId === selectedAcademicYearId
    );
    const patch = drafts[studentId];
    return {
      sickDays: patch?.sickDays ?? existing?.sickDays ?? 0,
      excusedDays: patch?.excusedDays ?? existing?.excusedDays ?? 0,
      unexcusedDays: patch?.unexcusedDays ?? existing?.unexcusedDays ?? 0,
    };
  };

  const handleSave = async () => {
    const records: AttendanceRecord[] = students.map((s) => {
      const vals = getAttendance(s.id);
      return {
        id: `att_${s.id}_${selectedAcademicYearId}`,
        studentId: s.id,
        classId,
        academicYearId: selectedAcademicYearId,
        ...vals,
      };
    });

    for (const r of records) {
      await persistRecord('attendance', r);
    }

    updateDataset(
      (prev) => {
        const kept = prev.attendance.filter(
          (a) => !records.some((r) => r.id === a.id)
        );
        return { ...prev, attendance: [...kept, ...records] };
      },
      {
        action: 'SIMPAN_ABSENSI',
        entityType: 'attendance',
        entityId: classId,
        detail: `Menyimpan rekap kehadiran kelas ${classId} (${records.length} siswa).`,
      }
    );
    setDrafts({});
    notify('success', 'Rekap absensi semester tersimpan dan otomatis terhubung ke raport.');
  };

  return (
    <div className="space-y-5">
      <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Rekapitulasi Absensi</h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Catat ketidakhadiran Sakit, Izin, dan Tanpa Keterangan per siswa dan per kelas.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void handleSave()}
          className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#114B32] hover:bg-[#0b3523] text-white text-xs font-semibold rounded-lg whitespace-nowrap"
        >
          <Save className="w-4 h-4" />
          Simpan Rekap Absensi
        </button>
      </div>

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
                {p?.name} · {c.name}
              </option>
            );
          })}
        </select>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
            <tr>
              <th className="py-3 px-4">Peserta Didik</th>
              <th className="py-3 px-4 text-center">Sakit (Hari)</th>
              <th className="py-3 px-4 text-center">Izin (Hari)</th>
              <th className="py-3 px-4 text-center">Tanpa Keterangan (Hari)</th>
              <th className="py-3 px-4 text-center">Total</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {students.map((s) => {
              const val = getAttendance(s.id);
              const total = val.sickDays + val.excusedDays + val.unexcusedDays;
              return (
                <tr key={s.id}>
                  <td className="py-3 px-4">
                    <div className="font-semibold text-slate-900">{s.fullName}</div>
                    <div className="text-xs font-mono text-slate-500">NIS: {s.nis}</div>
                  </td>
                  {(['sickDays', 'excusedDays', 'unexcusedDays'] as const).map((k) => (
                    <td key={k} className="py-2.5 px-4 text-center">
                      <input
                        type="number"
                        min={0}
                        value={val[k]}
                        onChange={(e) =>
                          setDrafts((prev) => ({
                            ...prev,
                            [s.id]: {
                              ...val,
                              [k]: Math.max(0, Number(e.target.value)),
                            },
                          }))
                        }
                        aria-label={`${k} ${s.fullName}`}
                        className="w-20 px-2 py-1.5 text-center border border-slate-200 rounded tabular-nums"
                      />
                    </td>
                  ))}
                  <td className="py-3 px-4 text-center font-semibold tabular-nums text-slate-800">
                    {total} hari
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export const CocurricularView: React.FC = () => {
  const {
    dataset,
    selectedAcademicYearId,
    updateDataset,
    persistRecord,
    removeRecord,
    notify,
  } = useAcademic();

  const [studentId, setStudentId] = useState(dataset.students[0]?.id ?? '');
  const [form, setForm] = useState({
    activityName: '',
    themeOrObjective: '',
    description: '',
    period: 'Semester Ganjil 2026',
    outcome: '',
  });

  const list = dataset.cocurriculars.filter(
    (c) => c.studentId === studentId && c.academicYearId === selectedAcademicYearId
  );

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!studentId || !form.activityName.trim()) return;
    const record: CocurricularActivity = {
      id: `coc_${studentId}_${Date.now()}`,
      studentId,
      academicYearId: selectedAcademicYearId,
      ...form,
    };
    await persistRecord('cocurricular_activities', record);
    updateDataset((prev) => ({
      ...prev,
      cocurriculars: [...prev.cocurriculars, record],
    }));
    setForm((p) => ({
      ...p,
      activityName: '',
      themeOrObjective: '',
      description: '',
      outcome: '',
    }));
    notify('success', 'Kegiatan kokurikuler disimpan.');
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-5">
        <h1 className="text-xl font-bold text-slate-900">Kegiatan Kokurikuler</h1>
        <p className="text-sm text-slate-600 mt-0.5">
          Pengelolaan kegiatan kokurikuler yang disesuaikan dengan kebijakan kurikulum terbaru (Permendikdasmen Nomor 13 Tahun 2025).
        </p>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-4">
        <label className="block text-xs font-medium text-slate-600 mb-1">
          Peserta Didik
        </label>
        <select
          value={studentId}
          onChange={(e) => setStudentId(e.target.value)}
          className="w-full max-w-md px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
        >
          {dataset.students.map((s) => (
            <option key={s.id} value={s.id}>
              {s.fullName} ({s.nis})
            </option>
          ))}
        </select>
      </div>

      <form
        onSubmit={(e) => void handleAdd(e)}
        className="bg-white border border-slate-200 rounded-xl p-5 space-y-3"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Nama Kegiatan *
            </label>
            <input
              required
              type="text"
              value={form.activityName}
              onChange={(e) => setForm({ ...form, activityName: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Periode Pelaksanaan
            </label>
            <input
              type="text"
              value={form.period}
              onChange={(e) => setForm({ ...form, period: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Tema / Tujuan Pembelajaran Kokurikuler *
            </label>
            <input
              required
              type="text"
              value={form.themeOrObjective}
              onChange={(e) =>
                setForm({ ...form, themeOrObjective: e.target.value })
              }
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Deskripsi Kegiatan
            </label>
            <textarea
              rows={2}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Hasil atau Capaian Peserta Didik
            </label>
            <textarea
              rows={2}
              value={form.outcome}
              onChange={(e) => setForm({ ...form, outcome: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
            />
          </div>
        </div>
        <div className="flex justify-end">
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#114B32] hover:bg-[#0b3523] text-white text-sm font-semibold rounded-lg"
          >
            <Plus className="w-4 h-4" />
            Tambah Kokurikuler
          </button>
        </div>
      </form>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
            <tr>
              <th className="py-3 px-4">Kegiatan & Periode</th>
              <th className="py-3 px-4">Tema / Tujuan</th>
              <th className="py-3 px-4">Capaian</th>
              <th className="py-3 px-4 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {list.map((it) => (
              <tr key={it.id}>
                <td className="py-3 px-4">
                  <div className="font-semibold">{it.activityName}</div>
                  <div className="text-xs text-slate-500">{it.period}</div>
                </td>
                <td className="py-3 px-4 text-xs text-slate-700">
                  {it.themeOrObjective}
                </td>
                <td className="py-3 px-4 text-xs text-slate-600">{it.outcome}</td>
                <td className="py-3 px-4 text-right">
                  <button
                    type="button"
                    onClick={() => {
                      void removeRecord('cocurricular_activities', it.id);
                      updateDataset((prev) => ({
                        ...prev,
                        cocurriculars: prev.cocurriculars.filter((c) => c.id !== it.id),
                      }));
                    }}
                    className="p-1.5 text-slate-500 hover:text-red-700"
                    aria-label="Hapus kokurikuler"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export const ExtracurricularView: React.FC = () => {
  const {
    dataset,
    selectedAcademicYearId,
    updateDataset,
    persistRecord,
    removeRecord,
    notify,
  } = useAcademic();

  const [studentId, setStudentId] = useState(dataset.students[0]?.id ?? '');
  const [activityName, setActivityName] = useState('Pramuka');
  const [predicate, setPredicate] = useState('Baik');
  const [notes, setNotes] = useState('');

  const list = dataset.extracurriculars.filter(
    (e) => e.studentId === studentId && e.academicYearId === selectedAcademicYearId
  );

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const record: ExtracurricularAssessment = {
      id: `ext_${studentId}_${Date.now()}`,
      studentId,
      academicYearId: selectedAcademicYearId,
      activityName,
      predicate,
      notes,
    };
    await persistRecord('extracurricular_assessments', record);
    updateDataset((prev) => ({
      ...prev,
      extracurriculars: [...prev.extracurriculars, record],
    }));
    setNotes('');
    notify('success', 'Nilai ekstrakurikuler disimpan.');
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Ekstrakurikuler (Opsional)</h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Bagian ini dapat ditampilkan atau disembunyikan pada raport melalui Pengaturan Lembaga.
          </p>
        </div>
        <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700">
          <input
            type="checkbox"
            checked={dataset.institution.showExtracurricularOnReport}
            onChange={(e) => {
              const updated = {
                ...dataset.institution,
                showExtracurricularOnReport: e.target.checked,
              };
              void persistRecord('institution_settings', updated);
              updateDataset((prev) => ({ ...prev, institution: updated }));
            }}
          />
          Tampilkan pada Cetakan Raport
        </label>
      </div>

      <form
        onSubmit={(e) => void handleAdd(e)}
        className="bg-white border border-slate-200 rounded-xl p-5 grid grid-cols-1 sm:grid-cols-4 gap-3 items-end"
      >
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">
            Peserta Didik
          </label>
          <select
            value={studentId}
            onChange={(e) => setStudentId(e.target.value)}
            className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
          >
            {dataset.students.map((s) => (
              <option key={s.id} value={s.id}>
                {s.fullName}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">
            Nama Ekstrakurikuler
          </label>
          <input
            type="text"
            value={activityName}
            onChange={(e) => setActivityName(e.target.value)}
            className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">
            Predikat
          </label>
          <select
            value={predicate}
            onChange={(e) => setPredicate(e.target.value)}
            className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
          >
            <option value="Sangat Baik">Sangat Baik</option>
            <option value="Baik">Baik</option>
            <option value="Cukup">Cukup</option>
          </select>
        </div>
        <button
          type="submit"
          className="px-4 py-2 bg-[#114B32] text-white text-sm font-semibold rounded-lg"
        >
          Tambah
        </button>
        <div className="sm:col-span-4">
          <input
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Keterangan keaktifan peserta didik..."
            className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
          />
        </div>
      </form>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
            <tr>
              <th className="py-3 px-4">Kegiatan</th>
              <th className="py-3 px-4">Predikat</th>
              <th className="py-3 px-4">Keterangan</th>
              <th className="py-3 px-4 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {list.map((ex) => (
              <tr key={ex.id}>
                <td className="py-3 px-4 font-medium">{ex.activityName}</td>
                <td className="py-3 px-4 font-semibold text-[#114B32]">{ex.predicate}</td>
                <td className="py-3 px-4 text-xs text-slate-600">{ex.notes}</td>
                <td className="py-3 px-4 text-right">
                  <button
                    type="button"
                    onClick={() => {
                      void removeRecord('extracurricular_assessments', ex.id);
                      updateDataset((prev) => ({
                        ...prev,
                        extracurriculars: prev.extracurriculars.filter(
                          (item) => item.id !== ex.id
                        ),
                      }));
                    }}
                    className="p-1.5 text-slate-500 hover:text-red-700"
                    aria-label="Hapus ekstrakurikuler"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export const HomeroomNotesView: React.FC = () => {
  const { dataset, selectedAcademicYearId, updateDataset, persistRecord, notify } =
    useAcademic();

  const [classId, setClassId] = useState('cls-7');
  const students = useMemo(
    () => dataset.students.filter((s) => s.classId === classId),
    [dataset.students, classId]
  );
  const [studentId, setStudentId] = useState(students[0]?.id ?? '');
  const effectiveStudentId =
    students.find((s) => s.id === studentId)?.id ?? students[0]?.id ?? '';

  const existing = dataset.homeroomNotes.find(
    (n) =>
      n.studentId === effectiveStudentId &&
      n.academicYearId === selectedAcademicYearId
  );

  const [form, setForm] = useState<Omit<HomeroomNote, 'id' | 'studentId' | 'academicYearId'>>({
    developmentSummary: existing?.developmentSummary ?? '',
    disciplineNote: existing?.disciplineNote ?? '',
    responsibilityNote: existing?.responsibilityNote ?? '',
    strengths: existing?.strengths ?? '',
    improvementsNeeded: existing?.improvementsNeeded ?? '',
    nextSemesterAdvice: existing?.nextSemesterAdvice ?? '',
  });

  const handleSelectStudent = (sid: string) => {
    setStudentId(sid);
    const found = dataset.homeroomNotes.find(
      (n) => n.studentId === sid && n.academicYearId === selectedAcademicYearId
    );
    setForm({
      developmentSummary: found?.developmentSummary ?? '',
      disciplineNote: found?.disciplineNote ?? '',
      responsibilityNote: found?.responsibilityNote ?? '',
      strengths: found?.strengths ?? '',
      improvementsNeeded: found?.improvementsNeeded ?? '',
      nextSemesterAdvice: found?.nextSemesterAdvice ?? '',
    });
  };

  const applyHelperPhrase = (phrase: string) => {
    setForm((prev) => ({
      ...prev,
      developmentSummary: prev.developmentSummary
        ? `${prev.developmentSummary} ${phrase}`
        : phrase,
    }));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!effectiveStudentId) return;
    const record: HomeroomNote = {
      id: existing?.id ?? `note_${effectiveStudentId}_${selectedAcademicYearId}`,
      studentId: effectiveStudentId,
      academicYearId: selectedAcademicYearId,
      ...form,
    };
    await persistRecord('homeroom_notes', record);
    updateDataset(
      (prev) => ({
        ...prev,
        homeroomNotes: [
          ...prev.homeroomNotes.filter((n) => n.id !== record.id),
          record,
        ],
      }),
      {
        action: 'SIMPAN_CATATAN_WALI',
        entityType: 'homeroom_notes',
        entityId: record.id,
        detail: `Menyimpan catatan wali kelas untuk siswa ${effectiveStudentId}.`,
      }
    );
    notify('success', 'Catatan wali kelas berhasil disimpan.');
  };

  return (
    <div className="space-y-5">
      <div className="bg-white border border-slate-200 rounded-xl p-5">
        <h1 className="text-xl font-bold text-slate-900">Catatan Wali Kelas</h1>
        <p className="text-sm text-slate-600 mt-0.5">
          Diinput langsung oleh wali kelas berdasarkan observasi nyata perkembangan peserta didik.
        </p>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">
            Kelas
          </label>
          <select
            value={classId}
            onChange={(e) => setClassId(e.target.value)}
            className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
          >
            {dataset.classes.map((c) => {
              const p = dataset.programs.find((pr) => pr.id === c.programId);
              return (
                <option key={c.id} value={c.id}>
                  {p?.name} · {c.name}
                </option>
              );
            })}
          </select>
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">
            Peserta Didik
          </label>
          <select
            value={effectiveStudentId}
            onChange={(e) => handleSelectStudent(e.target.value)}
            className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
          >
            {students.map((s) => (
              <option key={s.id} value={s.id}>
                {s.fullName} ({s.nis})
              </option>
            ))}
          </select>
        </div>
      </div>

      <form
        onSubmit={(e) => void handleSave(e)}
        className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
      >
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="text-xs font-semibold text-slate-700">
              Perkembangan Peserta Didik *
            </label>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() =>
                  applyHelperPhrase(
                    'Menunjukkan sikap belajar yang tekun dan aktif dalam sesi tatap muka.'
                  )
                }
                className="px-2 py-1 text-[11px] bg-slate-100 hover:bg-slate-200 text-slate-700 rounded"
              >
                + Bantuan Kalimat Aktif
              </button>
              <button
                type="button"
                onClick={() =>
                  applyHelperPhrase(
                    'Perlu pendampingan lebih lanjut dalam ketepatan waktu pengumpulan modul tugas.'
                  )
                }
                className="px-2 py-1 text-[11px] bg-slate-100 hover:bg-slate-200 text-slate-700 rounded"
              >
                + Bantuan Kalimat Penguatan
              </button>
            </div>
          </div>
          <textarea
            required
            rows={3}
            value={form.developmentSummary}
            onChange={(e) =>
              setForm({ ...form, developmentSummary: e.target.value })
            }
            className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Kedisiplinan
            </label>
            <input
              type="text"
              value={form.disciplineNote}
              onChange={(e) => setForm({ ...form, disciplineNote: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Tanggung Jawab
            </label>
            <input
              type="text"
              value={form.responsibilityNote}
              onChange={(e) =>
                setForm({ ...form, responsibilityNote: e.target.value })
              }
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Kelebihan Peserta Didik
            </label>
            <input
              type="text"
              value={form.strengths}
              onChange={(e) => setForm({ ...form, strengths: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Hal yang Perlu Ditingkatkan
            </label>
            <input
              type="text"
              value={form.improvementsNeeded}
              onChange={(e) =>
                setForm({ ...form, improvementsNeeded: e.target.value })
              }
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Saran Semester Berikutnya
            </label>
            <input
              type="text"
              value={form.nextSemesterAdvice}
              onChange={(e) =>
                setForm({ ...form, nextSemesterAdvice: e.target.value })
              }
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
            />
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#114B32] hover:bg-[#0b3523] text-white text-sm font-semibold rounded-lg"
          >
            <Save className="w-4 h-4" />
            Simpan Catatan Wali Kelas
          </button>
        </div>
      </form>
    </div>
  );
};
