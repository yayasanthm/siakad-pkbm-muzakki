import React, { useMemo, useRef, useState } from 'react';
import { Download, FileSpreadsheet, Plus, Printer, Search, Trash2, Upload, Edit3 } from 'lucide-react';
import { useAcademic } from '../context/AcademicContext';
import type { Student } from '../types/academic';
import { validateUniqueStudentIds } from '../utils/academicRules';
import {
  downloadStudentTemplateExcel,
  exportStudentsToExcel,
  parseStudentsFile,
} from '../utils/excelHelper';
import { ConfirmDialog } from './ConfirmDialog';

const EMPTY_STUDENT_FORM: Omit<Student, 'id'> = {
  nis: '',
  nisn: '',
  fullName: '',
  gender: 'L',
  birthPlace: '',
  birthDate: '',
  religion: 'Islam',
  address: '',
  fatherName: '',
  motherName: '',
  parentJob: '',
  parentPhone: '',
  programId: 'prog-b',
  classId: 'cls-7',
  phase: 'Fase D',
  entryYear: '2026',
  status: 'Aktif',
};

export const StudentsView: React.FC = () => {
  const { dataset, updateDataset, persistRecord, removeRecord, notify, currentUser } =
    useAcademic();

  const [search, setSearch] = useState('');
  const [filterProgramId, setFilterProgramId] = useState('ALL');
  const [filterClassId, setFilterClassId] = useState('ALL');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<Omit<Student, 'id'>>(EMPTY_STUDENT_FORM);
  const [formError, setFormError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Student | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const canEdit =
    currentUser?.role === 'admin' || currentUser?.role === 'wali_kelas';

  const filteredStudents = useMemo(() => {
    const q = search.trim().toLowerCase();
    return dataset.students.filter((s) => {
      if (filterProgramId !== 'ALL' && s.programId !== filterProgramId) return false;
      if (filterClassId !== 'ALL' && s.classId !== filterClassId) return false;
      if (!q) return true;
      return (
        s.fullName.toLowerCase().includes(q) ||
        s.nis.toLowerCase().includes(q) ||
        s.nisn.toLowerCase().includes(q)
      );
    });
  }, [dataset.students, search, filterProgramId, filterClassId]);

  const openAddModal = () => {
    setEditingId(null);
    setForm(EMPTY_STUDENT_FORM);
    setFormError(null);
    setModalOpen(true);
  };

  const openEditModal = (stu: Student) => {
    const { id, ...rest } = stu;
    setEditingId(id);
    setForm(rest);
    setFormError(null);
    setModalOpen(true);
  };

  const handleProgramChange = (programId: string) => {
    const firstClass = dataset.classes.find((c) => c.programId === programId);
    setForm((prev) => ({
      ...prev,
      programId,
      classId: firstClass?.id ?? prev.classId,
      phase: firstClass?.phase ?? prev.phase,
    }));
  };

  const handleClassChange = (classId: string) => {
    const cls = dataset.classes.find((c) => c.id === classId);
    setForm((prev) => ({
      ...prev,
      classId,
      phase: cls?.phase ?? prev.phase,
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.fullName.trim()) {
      setFormError('Nama lengkap peserta didik wajib diisi.');
      return;
    }

    const uniqueness = validateUniqueStudentIds(dataset.students, {
      id: editingId ?? undefined,
      nis: form.nis,
      nisn: form.nisn,
    });

    if (!uniqueness.valid) {
      setFormError(uniqueness.error ?? 'NIS/NISN tidak valid.');
      return;
    }

    const record: Student = {
      id: editingId ?? `stu-${Date.now()}`,
      ...form,
      nis: form.nis.trim(),
      nisn: form.nisn.trim(),
      fullName: form.fullName.trim(),
    };

    try {
      await persistRecord('students', record);
      updateDataset(
        (prev) => ({
          ...prev,
          students: editingId
            ? prev.students.map((s) => (s.id === editingId ? record : s))
            : [record, ...prev.students],
        }),
        {
          action: editingId ? 'UBAH_PESERTA_DIDIK' : 'TAMBAH_PESERTA_DIDIK',
          entityType: 'students',
          entityId: record.id,
          detail: `${editingId ? 'Memperbarui' : 'Menambahkan'} peserta didik ${record.fullName} (NIS: ${record.nis}).`,
        }
      );
      notify(
        'success',
        editingId
          ? `Data ${record.fullName} berhasil diperbarui.`
          : `Peserta didik ${record.fullName} berhasil ditambahkan.`
      );
      setModalOpen(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Gagal menyimpan data siswa.');
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await removeRecord('students', deleteTarget.id);
      updateDataset(
        (prev) => ({
          ...prev,
          students: prev.students.filter((s) => s.id !== deleteTarget.id),
        }),
        {
          action: 'HAPUS_PESERTA_DIDIK',
          entityType: 'students',
          entityId: deleteTarget.id,
          detail: `Menghapus peserta didik ${deleteTarget.fullName} (NIS: ${deleteTarget.nis}).`,
        }
      );
      notify('success', `Data ${deleteTarget.fullName} telah dihapus.`);
    } catch {
      notify('error', 'Gagal menghapus peserta didik.');
    } finally {
      setDeleteTarget(null);
    }
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const parsed = await parseStudentsFile(
        file,
        dataset.programs,
        dataset.classes
      );
      if (parsed.length === 0) {
        notify('error', 'Berkas tidak berisi baris peserta didik yang valid.');
        return;
      }

      const added: Student[] = [];
      let skipped = 0;
      const workingPool = [...dataset.students];

      for (const item of parsed) {
        const check = validateUniqueStudentIds(workingPool, item);
        if (!check.valid) {
          skipped++;
          continue;
        }
        const stu: Student = {
          id: `stu-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          ...item,
        };
        added.push(stu);
        workingPool.push(stu);
      }

      for (const stu of added) {
        await persistRecord('students', stu);
      }

      updateDataset(
        (prev) => ({
          ...prev,
          students: [...added, ...prev.students],
        }),
        {
          action: 'IMPORT_PESERTA_DIDIK',
          entityType: 'students',
          entityId: 'batch',
          detail: `Import ${added.length} siswa dari ${file.name} (${skipped} dilewati karena duplikat NIS/NISN).`,
        }
      );

      notify(
        'success',
        `Berhasil mengimpor ${added.length} peserta didik.${skipped > 0 ? ` ${skipped} baris dilewati karena NIS/NISN ganda.` : ''}`
      );
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Gagal membaca file Excel/CSV.');
    } finally {
      e.target.value = '';
    }
  };

  return (
    <div className="space-y-5">
      {/* Header & Actions */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 no-print">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Data Peserta Didik</h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Kelola data induk warga belajar Paket A, Paket B, dan Paket C tanpa duplikasi NIS/NISN.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept=".xlsx,.xls,.csv"
            onChange={(e) => void handleImportFile(e)}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => downloadStudentTemplateExcel()}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap"
          >
            <FileSpreadsheet className="w-4 h-4" />
            Template Excel
          </button>
          {canEdit && (
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap"
            >
              <Upload className="w-4 h-4" />
              Import Excel / CSV
            </button>
          )}
          <button
            type="button"
            onClick={() =>
              exportStudentsToExcel(
                filteredStudents,
                dataset.programs,
                dataset.classes
              )
            }
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap"
          >
            <Download className="w-4 h-4" />
            Export Excel
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap"
          >
            <Printer className="w-4 h-4" />
            Cetak Daftar
          </button>
          {canEdit && (
            <button
              type="button"
              onClick={openAddModal}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#114B32] hover:bg-[#0b3523] rounded-lg transition-colors whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              Tambah Peserta Didik
            </button>
          )}
        </div>
      </div>

      {/* Filter & Search */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 grid grid-cols-1 md:grid-cols-3 gap-3 no-print">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama, NIS, atau NISN..."
            aria-label="Cari peserta didik"
            className="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-lg"
          />
        </div>
        <select
          value={filterProgramId}
          onChange={(e) => {
            setFilterProgramId(e.target.value);
            setFilterClassId('ALL');
          }}
          aria-label="Filter Program"
          className="px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
        >
          <option value="ALL">Semua Program Pendidikan</option>
          {dataset.programs.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name} ({p.equivalentLevel})
            </option>
          ))}
        </select>
        <select
          value={filterClassId}
          onChange={(e) => setFilterClassId(e.target.value)}
          aria-label="Filter Kelas"
          className="px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
        >
          <option value="ALL">Semua Kelas</option>
          {dataset.classes
            .filter(
              (c) => filterProgramId === 'ALL' || c.programId === filterProgramId
            )
            .map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} ({c.phase})
              </option>
            ))}
        </select>
      </div>

      {/* Print-only Institution Header */}
      <div className="hidden print:block mb-4 border-b-2 border-black pb-3">
        <div className="flex items-center gap-4">
          <img
            src={dataset.institution.logoPath}
            alt={dataset.institution.displayName}
            className="w-16 h-16 object-contain"
          />
          <div>
            <h2 className="text-lg font-bold">{dataset.institution.displayName}</h2>
            <p className="text-xs">{dataset.institution.address}</p>
            <p className="text-xs font-semibold mt-1">
              DAFTAR PESERTA DIDIK ({filteredStudents.length} Orang)
            </p>
          </div>
        </div>
      </div>

      {/* Data Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
              <tr>
                <th className="py-3 px-4">No</th>
                <th className="py-3 px-4">NIS / NISN</th>
                <th className="py-3 px-4">Nama Lengkap</th>
                <th className="py-3 px-4">L/P</th>
                <th className="py-3 px-4">Program & Kelas</th>
                <th className="py-3 px-4">Fase</th>
                <th className="py-3 px-4">Status</th>
                {canEdit && <th className="py-3 px-4 text-right no-print">Aksi</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredStudents.length === 0 ? (
                <tr>
                  <td
                    colSpan={canEdit ? 8 : 7}
                    className="py-10 text-center text-sm text-slate-500"
                  >
                    Belum ada peserta didik yang sesuai dengan filter.
                  </td>
                </tr>
              ) : (
                filteredStudents.map((stu, idx) => {
                  const prog = dataset.programs.find((p) => p.id === stu.programId);
                  const cls = dataset.classes.find((c) => c.id === stu.classId);
                  return (
                    <tr key={stu.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4 tabular-nums text-slate-500">
                        {idx + 1}
                      </td>
                      <td className="py-3 px-4 font-mono text-xs tabular-nums text-slate-700">
                        <div>{stu.nis}</div>
                        <div className="text-slate-400">{stu.nisn}</div>
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-semibold text-slate-900">
                          {stu.fullName}
                        </div>
                        <div className="text-xs text-slate-500">
                          {stu.birthPlace || '-'}, {stu.birthDate || '-'}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-slate-700">{stu.gender}</td>
                      <td className="py-3 px-4 text-slate-700">
                        {prog?.name ?? '-'} · {cls?.name ?? '-'}
                      </td>
                      <td className="py-3 px-4 text-slate-600">{stu.phase}</td>
                      <td className="py-3 px-4 text-xs font-medium text-emerald-800">
                        {stu.status}
                      </td>
                      {canEdit && (
                        <td className="py-3 px-4 text-right no-print">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => openEditModal(stu)}
                              aria-label={`Edit ${stu.fullName}`}
                              className="p-1.5 text-slate-600 hover:text-[#114B32] hover:bg-slate-100 rounded-md"
                            >
                              <Edit3 className="w-4 h-4" />
                            </button>
                            {currentUser?.role === 'admin' && (
                              <button
                                type="button"
                                onClick={() => setDeleteTarget(stu)}
                                aria-label={`Hapus ${stu.fullName}`}
                                className="p-1.5 text-slate-500 hover:text-red-700 hover:bg-red-50 rounded-md"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        </td>
                      )}
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Add / Edit */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-labelledby="student-modal-title"
        >
          <div className="bg-white border border-slate-200 rounded-xl max-w-2xl w-full p-6 my-8 shadow-lg">
            <h2
              id="student-modal-title"
              className="text-lg font-bold text-slate-900 mb-4"
            >
              {editingId ? 'Edit Data Peserta Didik' : 'Tambah Peserta Didik Baru'}
            </h2>

            {formError && (
              <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
                {formError}
              </div>
            )}

            <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    NIS *
                  </label>
                  <input
                    required
                    type="text"
                    value={form.nis}
                    onChange={(e) => setForm({ ...form, nis: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    NISN *
                  </label>
                  <input
                    required
                    type="text"
                    value={form.nisn}
                    onChange={(e) => setForm({ ...form, nisn: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Nama Lengkap *
                  </label>
                  <input
                    required
                    type="text"
                    value={form.fullName}
                    onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Jenis Kelamin
                  </label>
                  <select
                    value={form.gender}
                    onChange={(e) =>
                      setForm({ ...form, gender: e.target.value as 'L' | 'P' })
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
                  >
                    <option value="L">Laki-laki</option>
                    <option value="P">Perempuan</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Agama
                  </label>
                  <input
                    type="text"
                    value={form.religion ?? ''}
                    onChange={(e) => setForm({ ...form, religion: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Tempat Lahir
                  </label>
                  <input
                    type="text"
                    value={form.birthPlace ?? ''}
                    onChange={(e) => setForm({ ...form, birthPlace: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Tanggal Lahir
                  </label>
                  <input
                    type="date"
                    value={form.birthDate ?? ''}
                    onChange={(e) => setForm({ ...form, birthDate: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Alamat
                  </label>
                  <input
                    type="text"
                    value={form.address ?? ''}
                    onChange={(e) => setForm({ ...form, address: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Nama Ayah
                  </label>
                  <input
                    type="text"
                    value={form.fatherName ?? ''}
                    onChange={(e) => setForm({ ...form, fatherName: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Nama Ibu
                  </label>
                  <input
                    type="text"
                    value={form.motherName ?? ''}
                    onChange={(e) => setForm({ ...form, motherName: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Pekerjaan Orang Tua
                  </label>
                  <input
                    type="text"
                    value={form.parentJob ?? ''}
                    onChange={(e) => setForm({ ...form, parentJob: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Nomor HP Orang Tua
                  </label>
                  <input
                    type="text"
                    value={form.parentPhone ?? ''}
                    onChange={(e) => setForm({ ...form, parentPhone: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Program Pendidikan
                  </label>
                  <select
                    value={form.programId}
                    onChange={(e) => handleProgramChange(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
                  >
                    {dataset.programs.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({p.equivalentLevel})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Kelas
                  </label>
                  <select
                    value={form.classId}
                    onChange={(e) => handleClassChange(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
                  >
                    {dataset.classes
                      .filter((c) => c.programId === form.programId)
                      .map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name} ({c.phase})
                        </option>
                      ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Fase Pembelajaran
                  </label>
                  <input
                    type="text"
                    value={form.phase}
                    onChange={(e) => setForm({ ...form, phase: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Tahun Masuk & Status
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={form.entryYear}
                      onChange={(e) => setForm({ ...form, entryYear: e.target.value })}
                      className="w-1/2 px-3 py-2 text-sm border border-slate-200 rounded-lg"
                    />
                    <select
                      value={form.status}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          status: e.target.value as Student['status'],
                        })
                      }
                      className="w-1/2 px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
                    >
                      <option value="Aktif">Aktif</option>
                      <option value="Lulus">Lulus</option>
                      <option value="Pindah">Pindah</option>
                      <option value="Keluar">Keluar</option>
                    </select>
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-sm font-semibold text-white bg-[#114B32] hover:bg-[#0b3523] rounded-lg"
                >
                  Simpan Peserta Didik
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Hapus Peserta Didik?"
        description={`Apakah Anda yakin ingin menghapus data peserta didik ${deleteTarget?.fullName ?? ''} (NIS: ${deleteTarget?.nis ?? ''})? Tindakan ini tidak dapat dibatalkan.`}
        confirmLabel="Hapus Data"
        onConfirm={() => void confirmDelete()}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};
