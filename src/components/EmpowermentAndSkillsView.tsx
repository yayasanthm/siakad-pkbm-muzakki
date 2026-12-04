import React, { useMemo, useState } from 'react';
import { Plus, Save, Trash2 } from 'lucide-react';
import { useAcademic } from '../context/AcademicContext';
import type { EmpowermentAssessment, SkillsAssessment } from '../types/academic';

export const EmpowermentView: React.FC = () => {
  const {
    dataset,
    selectedAcademicYearId,
    updateDataset,
    persistRecord,
    removeRecord,
    notify,
  } = useAcademic();

  const [classId, setClassId] = useState('cls-7');
  const [newAspect, setNewAspect] = useState('');
  const students = useMemo(
    () => dataset.students.filter((s) => s.classId === classId),
    [dataset.students, classId]
  );

  const [studentId, setStudentId] = useState(students[0]?.id ?? '');
  const effectiveStudentId =
    students.find((s) => s.id === studentId)?.id ?? students[0]?.id ?? '';

  const items = dataset.empowerments.filter(
    (e) =>
      e.studentId === effectiveStudentId &&
      e.academicYearId === selectedAcademicYearId
  );

  const [form, setForm] = useState({
    activityName: '',
    aspect: dataset.empowermentAspects[0] ?? 'Kemandirian',
    scoreOrPredicate: 'Baik',
    developmentDescription: '',
    mentorTeacherId: dataset.teachers[1]?.id ?? '',
  });

  const handleAddAspect = () => {
    const trimmed = newAspect.trim();
    if (!trimmed) return;
    if (dataset.empowermentAspects.includes(trimmed)) {
      notify('info', 'Aspek pemberdayaan sudah tersedia.');
      return;
    }
    updateDataset((prev) => ({
      ...prev,
      empowermentAspects: [...prev.empowermentAspects, trimmed],
    }));
    setNewAspect('');
    notify('success', `Aspek "${trimmed}" ditambahkan.`);
  };

  const handleAddRecord = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!effectiveStudentId || !form.activityName.trim()) return;
    const record: EmpowermentAssessment = {
      id: `emp_${effectiveStudentId}_${Date.now()}`,
      studentId: effectiveStudentId,
      academicYearId: selectedAcademicYearId,
      activityName: form.activityName.trim(),
      aspect: form.aspect,
      scoreOrPredicate: form.scoreOrPredicate,
      developmentDescription: form.developmentDescription.trim(),
      mentorTeacherId: form.mentorTeacherId,
    };
    await persistRecord('empowerment_assessments', record);
    updateDataset(
      (prev) => ({ ...prev, empowerments: [...prev.empowerments, record] }),
      {
        action: 'TAMBAH_PEMBERDAYAAN',
        entityType: 'empowerment_assessments',
        entityId: record.id,
        detail: `Menambahkan penilaian pemberdayaan (${record.aspect}) untuk ${effectiveStudentId}.`,
      }
    );
    setForm((p) => ({ ...p, activityName: '', developmentDescription: '' }));
    notify('success', 'Penilaian pemberdayaan disimpan.');
  };

  const handleDelete = async (id: string) => {
    await removeRecord('empowerment_assessments', id);
    updateDataset((prev) => ({
      ...prev,
      empowerments: prev.empowerments.filter((e) => e.id !== id),
    }));
    notify('success', 'Catatan pemberdayaan dihapus.');
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-5">
        <h1 className="text-xl font-bold text-slate-900">Penilaian Pemberdayaan</h1>
        <p className="text-sm text-slate-600 mt-0.5">
          Modul penguatan kemandirian, kepercayaan diri, komunikasi, partisipasi sosial, dan pengembangan diri warga belajar.
        </p>
      </div>

      {/* Filters & Custom Aspect Manager */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 grid grid-cols-1 lg:grid-cols-3 gap-4">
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
            onChange={(e) => setStudentId(e.target.value)}
            className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
          >
            {students.map((s) => (
              <option key={s.id} value={s.id}>
                {s.fullName} ({s.nis})
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">
            Tambah Aspek Pemberdayaan Baru
          </label>
          <div className="flex gap-2">
            <input
              type="text"
              value={newAspect}
              onChange={(e) => setNewAspect(e.target.value)}
              placeholder="Contoh: Literasi Keuangan"
              className="flex-1 px-3 py-2 text-sm border border-slate-200 rounded-lg"
            />
            <button
              type="button"
              onClick={handleAddAspect}
              className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold rounded-lg"
            >
              Tambah
            </button>
          </div>
        </div>
      </div>

      {/* Add Form */}
      <form
        onSubmit={(e) => void handleAddRecord(e)}
        className="bg-white border border-slate-200 rounded-xl p-5 space-y-4"
      >
        <h2 className="text-sm font-bold text-slate-900">
          Input Penilaian Pemberdayaan
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Nama Kegiatan *
            </label>
            <input
              required
              type="text"
              value={form.activityName}
              onChange={(e) => setForm({ ...form, activityName: e.target.value })}
              placeholder="Forum Diskusi Komunitas"
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Aspek Penilaian
            </label>
            <select
              value={form.aspect}
              onChange={(e) => setForm({ ...form, aspect: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
            >
              {dataset.empowermentAspects.map((asp) => (
                <option key={asp} value={asp}>
                  {asp}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Nilai / Predikat
            </label>
            <select
              value={form.scoreOrPredicate}
              onChange={(e) =>
                setForm({ ...form, scoreOrPredicate: e.target.value })
              }
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
            >
              <option value="Sangat Baik">Sangat Baik</option>
              <option value="Baik">Baik</option>
              <option value="Cukup">Cukup</option>
              <option value="Perlu Bimbingan">Perlu Bimbingan</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Guru Pembimbing
            </label>
            <select
              value={form.mentorTeacherId}
              onChange={(e) =>
                setForm({ ...form, mentorTeacherId: e.target.value })
              }
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
            >
              {dataset.teachers.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.fullName}
                </option>
              ))}
            </select>
          </div>
          <div className="sm:col-span-2 lg:col-span-4">
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Deskripsi Perkembangan *
            </label>
            <textarea
              required
              rows={2}
              value={form.developmentDescription}
              onChange={(e) =>
                setForm({ ...form, developmentDescription: e.target.value })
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
            <Plus className="w-4 h-4" />
            Simpan Pemberdayaan
          </button>
        </div>
      </form>

      {/* List */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
            <tr>
              <th className="py-3 px-4">Kegiatan</th>
              <th className="py-3 px-4">Aspek</th>
              <th className="py-3 px-4">Predikat</th>
              <th className="py-3 px-4">Deskripsi Perkembangan</th>
              <th className="py-3 px-4 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {items.length === 0 ? (
              <tr>
                <td colSpan={5} className="py-8 text-center text-slate-500">
                  Belum ada catatan pemberdayaan untuk peserta didik ini.
                </td>
              </tr>
            ) : (
              items.map((it) => (
                <tr key={it.id}>
                  <td className="py-3 px-4 font-medium text-slate-900">
                    {it.activityName}
                  </td>
                  <td className="py-3 px-4 text-slate-700">{it.aspect}</td>
                  <td className="py-3 px-4 font-semibold text-[#114B32]">
                    {it.scoreOrPredicate}
                  </td>
                  <td className="py-3 px-4 text-slate-600 text-xs">
                    {it.developmentDescription}
                  </td>
                  <td className="py-3 px-4 text-right">
                    <button
                      type="button"
                      onClick={() => void handleDelete(it.id)}
                      aria-label={`Hapus ${it.activityName}`}
                      className="p-1.5 text-slate-500 hover:text-red-700 rounded-md"
                    >
                      <Trash2 className="w-4 h-4" />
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

export const SkillsView: React.FC = () => {
  const {
    dataset,
    selectedAcademicYearId,
    updateDataset,
    persistRecord,
    removeRecord,
    notify,
  } = useAcademic();

  const [classId, setClassId] = useState('cls-7');
  const students = useMemo(
    () => dataset.students.filter((s) => s.classId === classId),
    [dataset.students, classId]
  );
  const [studentId, setStudentId] = useState(students[0]?.id ?? '');
  const effectiveStudentId =
    students.find((s) => s.id === studentId)?.id ?? students[0]?.id ?? '';

  const items = dataset.skills.filter(
    (sk) =>
      sk.studentId === effectiveStudentId &&
      sk.academicYearId === selectedAcademicYearId
  );

  const [form, setForm] = useState({
    skillName: 'Komputer & Teknologi Informasi',
    material: '',
    practiceScore: 85,
    projectScore: 85,
    productNote: '',
    predicate: 'Baik',
    competencyDescription: '',
  });

  const handleSaveSkill = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!effectiveStudentId || !form.skillName.trim()) return;
    const record: SkillsAssessment = {
      id: `skl_${effectiveStudentId}_${Date.now()}`,
      studentId: effectiveStudentId,
      academicYearId: selectedAcademicYearId,
      ...form,
    };
    await persistRecord('skills_assessments', record);
    updateDataset(
      (prev) => ({ ...prev, skills: [...prev.skills, record] }),
      {
        action: 'TAMBAH_KETERAMPILAN',
        entityType: 'skills_assessments',
        entityId: record.id,
        detail: `Menyimpan penilaian keterampilan ${record.skillName}.`,
      }
    );
    setForm((p) => ({
      ...p,
      material: '',
      productNote: '',
      competencyDescription: '',
    }));
    notify('success', 'Penilaian keterampilan berhasil disimpan.');
  };

  const handleDelete = async (id: string) => {
    await removeRecord('skills_assessments', id);
    updateDataset((prev) => ({
      ...prev,
      skills: prev.skills.filter((s) => s.id !== id),
    }));
    notify('success', 'Data keterampilan dihapus.');
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-5">
        <h1 className="text-xl font-bold text-slate-900">
          Penilaian Keterampilan & Vokasional
        </h1>
        <p className="text-sm text-slate-600 mt-0.5">
          Komputer, teknologi informasi, kewirausahaan, keterampilan fungsional, dan potensi daerah Kotabaru.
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
            onChange={(e) => setStudentId(e.target.value)}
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
        onSubmit={(e) => void handleSaveSkill(e)}
        className="bg-white border border-slate-200 rounded-xl p-5 space-y-4"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Bidang Keterampilan *
            </label>
            <input
              required
              type="text"
              value={form.skillName}
              onChange={(e) => setForm({ ...form, skillName: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Materi Pokok *
            </label>
            <input
              required
              type="text"
              value={form.material}
              onChange={(e) => setForm({ ...form, material: e.target.value })}
              placeholder="Pengolah kata & spreadsheet"
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Predikat
            </label>
            <select
              value={form.predicate}
              onChange={(e) => setForm({ ...form, predicate: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
            >
              <option value="Sangat Baik">Sangat Baik</option>
              <option value="Baik">Baik</option>
              <option value="Cukup">Cukup</option>
              <option value="Perlu Bimbingan">Perlu Bimbingan</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Nilai Praktik
            </label>
            <input
              type="number"
              min={0}
              max={100}
              value={form.practiceScore}
              onChange={(e) =>
                setForm({ ...form, practiceScore: Number(e.target.value) })
              }
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg tabular-nums"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Nilai Proyek
            </label>
            <input
              type="number"
              min={0}
              max={100}
              value={form.projectScore}
              onChange={(e) =>
                setForm({ ...form, projectScore: Number(e.target.value) })
              }
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg tabular-nums"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Catatan Hasil Karya
            </label>
            <input
              type="text"
              value={form.productNote}
              onChange={(e) => setForm({ ...form, productNote: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
            />
          </div>
          <div className="sm:col-span-2 lg:col-span-3">
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Deskripsi Capaian Keterampilan *
            </label>
            <textarea
              required
              rows={2}
              value={form.competencyDescription}
              onChange={(e) =>
                setForm({ ...form, competencyDescription: e.target.value })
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
            Simpan Keterampilan
          </button>
        </div>
      </form>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
            <tr>
              <th className="py-3 px-4">Keterampilan & Materi</th>
              <th className="py-3 px-4">Praktik / Proyek</th>
              <th className="py-3 px-4">Predikat</th>
              <th className="py-3 px-4">Deskripsi Kompetensi</th>
              <th className="py-3 px-4 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {items.length === 0 ? (
              <tr>
                <td colSpan={5} className="py-8 text-center text-slate-500">
                  Belum ada penilaian keterampilan untuk peserta didik ini.
                </td>
              </tr>
            ) : (
              items.map((sk) => (
                <tr key={sk.id}>
                  <td className="py-3 px-4">
                    <div className="font-semibold text-slate-900">{sk.skillName}</div>
                    <div className="text-xs text-slate-500">{sk.material}</div>
                  </td>
                  <td className="py-3 px-4 tabular-nums text-xs">
                    Praktik: {sk.practiceScore} · Proyek: {sk.projectScore}
                  </td>
                  <td className="py-3 px-4 font-semibold text-[#114B32]">
                    {sk.predicate}
                  </td>
                  <td className="py-3 px-4 text-xs text-slate-600">
                    {sk.competencyDescription}
                  </td>
                  <td className="py-3 px-4 text-right">
                    <button
                      type="button"
                      onClick={() => void handleDelete(sk.id)}
                      aria-label={`Hapus ${sk.skillName}`}
                      className="p-1.5 text-slate-500 hover:text-red-700 rounded-md"
                    >
                      <Trash2 className="w-4 h-4" />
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
