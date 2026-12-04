import React, { useState } from 'react';
import { Calendar, Plus, Save } from 'lucide-react';
import { useAcademic } from '../context/AcademicContext';
import type { AcademicYear, SchoolClass } from '../types/academic';

export const ClassesView: React.FC = () => {
  const { dataset, updateDataset, persistRecord, notify, currentUser } = useAcademic();
  const isAdmin = currentUser?.role === 'admin';

  const handleClassUpdate = async (cls: SchoolClass, patch: Partial<SchoolClass>) => {
    const updated: SchoolClass = { ...cls, ...patch };
    await persistRecord('classes', updated);
    updateDataset(
      (prev) => ({
        ...prev,
        classes: prev.classes.map((c) => (c.id === cls.id ? updated : c)),
      }),
      {
        action: 'UBAH_KELAS',
        entityType: 'classes',
        entityId: cls.id,
        detail: `Memperbarui konfigurasi kelas ${updated.name} (Fase: ${updated.phase}).`,
      }
    );
    notify('success', `Pengaturan ${updated.name} diperbarui.`);
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-5">
        <h1 className="text-xl font-bold text-slate-900">Data Paket dan Kelas</h1>
        <p className="text-sm text-slate-600 mt-0.5">
          Struktur rombongan belajar pendidikan kesetaraan Paket A (Kelas 4–6), Paket B (Kelas 7–9), dan Paket C (Kelas 10–12).
        </p>
      </div>

      <div className="space-y-6">
        {dataset.programs.map((prog) => {
          const progClasses = dataset.classes.filter((c) => c.programId === prog.id);
          return (
            <div key={prog.id} className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between border-b border-slate-100 pb-3">
                <div>
                  <h2 className="text-base font-bold text-[#114B32]">
                    {prog.name} ({prog.equivalentLevel})
                  </h2>
                  <p className="text-xs text-slate-500">{prog.description}</p>
                </div>
                <span className="text-xs font-medium text-slate-600 tabular-nums">
                  {progClasses.length} Kelas ·{' '}
                  {dataset.students.filter((s) => s.programId === prog.id).length} Peserta Didik
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="bg-slate-50 text-xs font-semibold text-slate-600 border-b border-slate-200">
                    <tr>
                      <th className="py-2.5 px-3">Kelas</th>
                      <th className="py-2.5 px-3">Fase Pembelajaran</th>
                      <th className="py-3 px-3">Wali Kelas</th>
                      <th className="py-2.5 px-3 text-right">Jumlah Siswa</th>
                      <th className="py-2.5 px-3 text-right">Mata Pelajaran</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {progClasses.map((cls) => {
                      const stuCount = dataset.students.filter(
                        (s) => s.classId === cls.id
                      ).length;
                      const subCount = dataset.subjects.filter(
                        (s) => s.classId === cls.id
                      ).length;
                      return (
                        <tr key={cls.id}>
                          <td className="py-2.5 px-3 font-semibold text-slate-900">
                            {cls.name}
                          </td>
                          <td className="py-2.5 px-3">
                            {isAdmin ? (
                              <input
                                type="text"
                                value={cls.phase}
                                onChange={(e) =>
                                  void handleClassUpdate(cls, { phase: e.target.value })
                                }
                                aria-label={`Fase ${cls.name}`}
                                className="px-2.5 py-1 text-xs border border-slate-200 rounded-md w-28"
                              />
                            ) : (
                              <span>{cls.phase}</span>
                            )}
                          </td>
                          <td className="py-2.5 px-3">
                            {isAdmin ? (
                              <select
                                value={cls.homeroomTeacherId ?? ''}
                                onChange={(e) =>
                                  void handleClassUpdate(cls, {
                                    homeroomTeacherId: e.target.value,
                                  })
                                }
                                aria-label={`Wali kelas ${cls.name}`}
                                className="px-2.5 py-1 text-xs border border-slate-200 rounded-md bg-white"
                              >
                                <option value="">-- Pilih Wali Kelas --</option>
                                {dataset.teachers.map((t) => (
                                  <option key={t.id} value={t.id}>
                                    {t.fullName}
                                  </option>
                                ))}
                              </select>
                            ) : (
                              <span>
                                {dataset.teachers.find(
                                  (t) => t.id === cls.homeroomTeacherId
                                )?.fullName ?? '-'}
                              </span>
                            )}
                          </td>
                          <td className="py-2.5 px-3 text-right tabular-nums">
                            {stuCount}
                          </td>
                          <td className="py-2.5 px-3 text-right tabular-nums">
                            {subCount}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export const AcademicYearsView: React.FC = () => {
  const {
    dataset,
    updateDataset,
    persistRecord,
    selectedAcademicYearId,
    setSelectedAcademicYearId,
    notify,
    currentUser,
  } = useAcademic();

  const [newLabel, setNewLabel] = useState('2027/2028');
  const [newSemester, setNewSemester] = useState<'Ganjil' | 'Genap'>('Ganjil');
  const isAdmin = currentUser?.role === 'admin';

  const handleAddYear = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newLabel.trim()) return;
    const id = `ay-${newLabel.replace(/[^a-zA-Z0-9]/g, '-')}-${newSemester.toLowerCase()}`;
    if (dataset.academicYears.some((y) => y.id === id)) {
      notify('error', `Tahun pelajaran ${newLabel} Semester ${newSemester} sudah ada.`);
      return;
    }

    const record: AcademicYear = {
      id,
      label: newLabel.trim(),
      semester: newSemester,
      status: 'arsip',
    };
    await persistRecord('academic_years', record);
    updateDataset(
      (prev) => ({
        ...prev,
        academicYears: [...prev.academicYears, record],
      }),
      {
        action: 'TAMBAH_TAHUN_PELAJARAN',
        entityType: 'academic_years',
        entityId: record.id,
        detail: `Menambahkan tahun pelajaran ${record.label} Semester ${record.semester}.`,
      }
    );
    notify('success', `Tahun pelajaran ${record.label} (${record.semester}) ditambahkan.`);
  };

  const handleSetActive = async (target: AcademicYear) => {
    const updatedList = dataset.academicYears.map((y) => ({
      ...y,
      status:
        y.id === target.id
          ? ('aktif' as const)
          : y.status === 'aktif'
          ? ('selesai' as const)
          : y.status,
    }));

    for (const y of updatedList) {
      await persistRecord('academic_years', y);
    }

    updateDataset(
      (prev) => ({
        ...prev,
        academicYears: updatedList,
      }),
      {
        action: 'AKTIFKAN_TAHUN_PELAJARAN',
        entityType: 'academic_years',
        entityId: target.id,
        detail: `Mengaktifkan ${target.label} Semester ${target.semester}. Data semester lama tetap tersimpan utuh.`,
      }
    );
    setSelectedAcademicYearId(target.id);
    notify('success', `Tahun pelajaran aktif diatur ke ${target.label} (${target.semester}).`);
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-5">
        <h1 className="text-xl font-bold text-slate-900">Tahun Pelajaran & Semester</h1>
        <p className="text-sm text-slate-600 mt-0.5">
          Data setiap semester terisolasi berdasarkan tahun pelajaran sehingga arsip dan histori raport lama tidak pernah tertimpa.
        </p>
      </div>

      {isAdmin && (
        <form
          onSubmit={(e) => void handleAddYear(e)}
          className="bg-white border border-slate-200 rounded-xl p-5 flex flex-wrap items-end gap-3"
        >
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Tahun Pelajaran
            </label>
            <input
              type="text"
              value={newLabel}
              onChange={(e) => setNewLabel(e.target.value)}
              placeholder="2027/2028"
              className="px-3 py-2 text-sm border border-slate-200 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Semester
            </label>
            <select
              value={newSemester}
              onChange={(e) =>
                setNewSemester(e.target.value as 'Ganjil' | 'Genap')
              }
              className="px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
            >
              <option value="Ganjil">Ganjil</option>
              <option value="Genap">Genap</option>
            </select>
          </div>
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#114B32] hover:bg-[#0b3523] text-white text-sm font-semibold rounded-lg"
          >
            <Plus className="w-4 h-4" />
            Tambah Periode
          </button>
        </form>
      )}

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
            <tr>
              <th className="py-3 px-4">Tahun Pelajaran</th>
              <th className="py-3 px-4">Semester</th>
              <th className="py-3 px-4">Status</th>
              <th className="py-3 px-4 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {dataset.academicYears.map((ay) => (
              <tr key={ay.id}>
                <td className="py-3 px-4 font-semibold text-slate-900 flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-[#114B32]" />
                  {ay.label}
                </td>
                <td className="py-3 px-4">Semester {ay.semester}</td>
                <td className="py-3 px-4 capitalize font-medium text-slate-700">
                  {ay.status}
                </td>
                <td className="py-3 px-4 text-right space-x-2">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedAcademicYearId(ay.id);
                      notify('info', `Menampilkan data periode ${ay.label} Semester ${ay.semester}.`);
                    }}
                    className={`px-3 py-1.5 text-xs font-medium rounded-lg ${
                      selectedAcademicYearId === ay.id
                        ? 'bg-[#114B32] text-white'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    {selectedAcademicYearId === ay.id ? 'Sedang Ditampilkan' : 'Lihat Periode'}
                  </button>
                  {isAdmin && ay.status !== 'aktif' && (
                    <button
                      type="button"
                      onClick={() => void handleSetActive(ay)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold bg-amber-50 text-[#8A6508] hover:bg-amber-100 rounded-lg"
                    >
                      <Save className="w-3.5 h-3.5" />
                      Jadikan Aktif
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
