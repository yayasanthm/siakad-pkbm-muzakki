import React, { useState } from 'react';
import { Edit3, Plus, Search, Trash2 } from 'lucide-react';
import { useAcademic } from '../context/AcademicContext';
import type { Teacher } from '../types/academic';
import { ConfirmDialog } from './ConfirmDialog';

const EMPTY_TEACHER: Omit<Teacher, 'id'> = {
  nip: '',
  nuptk: '',
  fullName: '',
  gender: 'L',
  birthPlace: '',
  birthDate: '',
  lastEducation: 'S1',
  phone: '',
  email: '',
  address: '',
  status: 'Aktif',
  isHomeroom: false,
};

export const TeachersView: React.FC = () => {
  const { dataset, updateDataset, persistRecord, removeRecord, notify, currentUser } =
    useAcademic();

  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<Omit<Teacher, 'id'>>(EMPTY_TEACHER);
  const [deleteTarget, setDeleteTarget] = useState<Teacher | null>(null);

  const isAdmin = currentUser?.role === 'admin';

  const filteredTeachers = dataset.teachers.filter((t) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      t.fullName.toLowerCase().includes(q) ||
      (t.nuptk ?? '').toLowerCase().includes(q) ||
      (t.email ?? '').toLowerCase().includes(q)
    );
  });

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.fullName.trim()) {
      notify('error', 'Nama lengkap guru wajib diisi.');
      return;
    }

    const record: Teacher = {
      id: editingId ?? `tch-${Date.now()}`,
      ...form,
      fullName: form.fullName.trim(),
    };

    try {
      await persistRecord('teachers', record);
      updateDataset(
        (prev) => ({
          ...prev,
          teachers: editingId
            ? prev.teachers.map((t) => (t.id === editingId ? record : t))
            : [...prev.teachers, record],
        }),
        {
          action: editingId ? 'UBAH_GURU' : 'TAMBAH_GURU',
          entityType: 'teachers',
          entityId: record.id,
          detail: `${editingId ? 'Memperbarui' : 'Menambahkan'} guru ${record.fullName}.`,
        }
      );
      notify('success', `Data guru ${record.fullName} berhasil disimpan.`);
      setModalOpen(false);
    } catch {
      notify('error', 'Gagal menyimpan data guru.');
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    await removeRecord('teachers', deleteTarget.id);
    updateDataset(
      (prev) => ({
        ...prev,
        teachers: prev.teachers.filter((t) => t.id !== deleteTarget.id),
      }),
      {
        action: 'HAPUS_GURU',
        entityType: 'teachers',
        entityId: deleteTarget.id,
        detail: `Menghapus guru ${deleteTarget.fullName}.`,
      }
    );
    notify('success', `Data guru ${deleteTarget.fullName} telah dihapus.`);
    setDeleteTarget(null);
  };

  return (
    <div className="space-y-5">
      <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Data Guru & Tutor</h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Kelola biodata pendidik, NUPTK/NIP, serta penugasan kelas dan mata pelajaran per paket.
          </p>
        </div>
        {isAdmin && (
          <button
            type="button"
            onClick={() => {
              setEditingId(null);
              setForm(EMPTY_TEACHER);
              setModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#114B32] hover:bg-[#0b3523] rounded-lg whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            Tambah Guru / Tutor
          </button>
        )}
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-4">
        <div className="relative max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama guru, NUPTK, atau email..."
            className="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-lg"
          />
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
              <tr>
                <th className="py-3 px-4">No</th>
                <th className="py-3 px-4">Nama Lengkap & NIP/NUPTK</th>
                <th className="py-3 px-4">Pendidikan & Kontak</th>
                <th className="py-3 px-4">Penugasan Kelas & Mapel</th>
                <th className="py-3 px-4">Status</th>
                {isAdmin && <th className="py-3 px-4 text-right">Aksi</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredTeachers.map((t, idx) => {
                const assignedSubs = dataset.subjects.filter(
                  (sub) => sub.teacherId === t.id
                );
                const homeroomClasses = dataset.classes.filter(
                  (c) => c.homeroomTeacherId === t.id
                );
                const uniqueSubjectNames = Array.from(
                  new Set(assignedSubs.map((s) => s.name))
                );

                return (
                  <tr key={t.id} className="hover:bg-slate-50/70 align-top">
                    <td className="py-3 px-4 tabular-nums text-slate-500">{idx + 1}</td>
                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-900">{t.fullName}</div>
                      <div className="text-xs text-slate-500 font-mono">
                        {t.nip ? `NIP: ${t.nip}` : ''}
                        {t.nip && t.nuptk ? ' · ' : ''}
                        {t.nuptk ? `NUPTK: ${t.nuptk}` : 'Belum ada NUPTK'}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600 space-y-0.5">
                      <div>{t.lastEducation || '-'}</div>
                      <div>{t.phone || '-'} · {t.email || '-'}</div>
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-700 space-y-1 max-w-sm">
                      {homeroomClasses.length > 0 && (
                        <div className="font-semibold text-[#114B32]">
                          Wali Kelas: {homeroomClasses.map((c) => c.name).join(', ')}
                        </div>
                      )}
                      <div className="text-slate-600">
                        {uniqueSubjectNames.length > 0
                          ? `Mapel: ${uniqueSubjectNames.slice(0, 4).join(', ')}${
                              uniqueSubjectNames.length > 4
                                ? ` (+${uniqueSubjectNames.length - 4} lainnya)`
                                : ''
                            }`
                          : 'Belum ditugaskan pada mata pelajaran'}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-xs font-medium text-emerald-800">
                      {t.status}
                    </td>
                    {isAdmin && (
                      <td className="py-3 px-4 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              const { id, ...rest } = t;
                              setEditingId(id);
                              setForm(rest);
                              setModalOpen(true);
                            }}
                            aria-label={`Edit ${t.fullName}`}
                            className="p-1.5 text-slate-600 hover:text-[#114B32] hover:bg-slate-100 rounded-md"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(t)}
                            aria-label={`Hapus ${t.fullName}`}
                            className="p-1.5 text-slate-500 hover:text-red-700 hover:bg-red-50 rounded-md"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white border border-slate-200 rounded-xl max-w-xl w-full p-6 my-8 shadow-lg">
            <h2 className="text-lg font-bold text-slate-900 mb-4">
              {editingId ? 'Edit Data Guru' : 'Tambah Guru / Tutor Baru'}
            </h2>
            <form onSubmit={(e) => void handleSave(e)} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Nama Lengkap & Gelar *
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
                    NIP (Jika ada)
                  </label>
                  <input
                    type="text"
                    value={form.nip ?? ''}
                    onChange={(e) => setForm({ ...form, nip: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    NUPTK (Jika ada)
                  </label>
                  <input
                    type="text"
                    value={form.nuptk ?? ''}
                    onChange={(e) => setForm({ ...form, nuptk: e.target.value })}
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
                    Pendidikan Terakhir
                  </label>
                  <input
                    type="text"
                    value={form.lastEducation ?? ''}
                    onChange={(e) =>
                      setForm({ ...form, lastEducation: e.target.value })
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Nomor HP
                  </label>
                  <input
                    type="text"
                    value={form.phone ?? ''}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Email
                  </label>
                  <input
                    type="email"
                    value={form.email ?? ''}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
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
                    Status Guru
                  </label>
                  <select
                    value={form.status}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        status: e.target.value as 'Aktif' | 'Nonaktif',
                      })
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
                  >
                    <option value="Aktif">Aktif</option>
                    <option value="Nonaktif">Nonaktif</option>
                  </select>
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
                  Simpan Guru
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Hapus Data Guru?"
        description={`Hapus ${deleteTarget?.fullName ?? ''} dari daftar pendidik PKBM Muzakki?`}
        confirmLabel="Hapus"
        onConfirm={() => void confirmDelete()}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};
