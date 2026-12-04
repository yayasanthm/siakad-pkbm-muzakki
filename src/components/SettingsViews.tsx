import React, { useState } from 'react';
import { Download, RotateCcw, Save, ShieldCheck, Upload } from 'lucide-react';
import { useAcademic } from '../context/AcademicContext';
import type { InstitutionSettings, UserProfile, UserRole } from '../types/academic';

export const InstitutionSettingsView: React.FC = () => {
  const { dataset, updateDataset, persistRecord, notify, currentUser } = useAcademic();
  const isAdmin = currentUser?.role === 'admin';
  const [form, setForm] = useState<InstitutionSettings>(dataset.institution);

  const handleImageUpload = (
    e: React.ChangeEvent<HTMLInputElement>,
    field: 'principalSignatureDataUrl' | 'stampDataUrl'
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setForm((prev) => ({ ...prev, [field]: reader.result as string }));
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const updated: InstitutionSettings = {
      ...form,
      updatedAt: new Date().toISOString(),
    };
    await persistRecord('institution_settings', updated);
    updateDataset(
      (prev) => ({ ...prev, institution: updated }),
      {
        action: 'UBAH_IDENTITAS_LEMBAGA',
        entityType: 'institution_settings',
        entityId: updated.id,
        detail: `Memperbarui profil lembaga ${updated.displayName} (NPSN: ${updated.npsn || '-'}).`,
      }
    );
    notify('success', 'Pengaturan identitas PKBM Muzakki Kotabaru disimpan.');
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-5 flex items-center gap-4">
        <div className="w-16 h-16 bg-white border border-slate-200 rounded-lg p-1.5 flex items-center justify-center shrink-0">
          <img
            src={form.logoPath}
            alt={form.displayName}
            referrerPolicy="no-referrer"
            className="w-full h-full object-contain"
          />
        </div>
        <div>
          <h1 className="text-xl font-bold text-slate-900">Pengaturan Lembaga</h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Identitas resmi yang tampil pada aplikasi, kop raport PDF, dan dokumen administrasi. Logo resmi dipertahankan sesuai berkas asli.
          </p>
        </div>
      </div>

      <form
        onSubmit={(e) => void handleSave(e)}
        className="bg-white border border-slate-200 rounded-xl p-6 space-y-5"
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Nama Lembaga
            </label>
            <input
              disabled={!isAdmin}
              type="text"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Nama Tampilan
            </label>
            <input
              disabled={!isAdmin}
              type="text"
              value={form.displayName}
              onChange={(e) => setForm({ ...form, displayName: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              NPSN (Isi jika sudah diterbitkan resmi)
            </label>
            <input
              disabled={!isAdmin}
              type="text"
              value={form.npsn}
              onChange={(e) => setForm({ ...form, npsn: e.target.value })}
              placeholder="Belum diisi"
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Nomor HP / Telepon Lembaga
            </label>
            <input
              disabled={!isAdmin}
              type="text"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Email Lembaga
            </label>
            <input
              disabled={!isAdmin}
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="email@pkbmmuzakki.sch.id"
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Kode Pos
            </label>
            <input
              disabled={!isAdmin}
              type="text"
              value={form.postalCode}
              onChange={(e) => setForm({ ...form, postalCode: e.target.value })}
              placeholder="72111"
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
            />
          </div>
          <div className="md:col-span-2">
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Alamat Lengkap Lembaga
            </label>
            <textarea
              disabled={!isAdmin}
              rows={2}
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Nama Kepala PKBM
            </label>
            <input
              disabled={!isAdmin}
              type="text"
              value={form.principalName}
              onChange={(e) => setForm({ ...form, principalName: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Tempat Penerbitan Raport
              </label>
              <input
                disabled={!isAdmin}
                type="text"
                value={form.reportPlace}
                onChange={(e) => setForm({ ...form, reportPlace: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Tanggal Penerbitan Raport
              </label>
              <input
                disabled={!isAdmin}
                type="date"
                value={form.reportIssueDate}
                onChange={(e) =>
                  setForm({ ...form, reportIssueDate: e.target.value })
                }
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
              />
            </div>
          </div>
        </div>

        {/* Digital Signature & Stamp Upload */}
        <div className="border-t border-slate-100 pt-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="border border-slate-200 rounded-lg p-3 space-y-2">
            <p className="text-xs font-semibold text-slate-700">
              Unggah Tanda Tangan Kepala PKBM (Opsional)
            </p>
            <label className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-slate-100 hover:bg-slate-200 rounded-md cursor-pointer">
              <Upload className="w-3.5 h-3.5" />
              Pilih Gambar TTD
              <input
                type="file"
                accept="image/*"
                disabled={!isAdmin}
                onChange={(e) =>
                  handleImageUpload(e, 'principalSignatureDataUrl')
                }
                className="hidden"
              />
            </label>
            {form.principalSignatureDataUrl && (
              <img
                src={form.principalSignatureDataUrl}
                alt="Preview Tanda Tangan"
                className="h-14 object-contain border border-slate-100 p-1 rounded"
              />
            )}
          </div>
          <div className="border border-slate-200 rounded-lg p-3 space-y-2">
            <p className="text-xs font-semibold text-slate-700">
              Unggah Stempel Resmi Lembaga (Opsional)
            </p>
            <label className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-slate-100 hover:bg-slate-200 rounded-md cursor-pointer">
              <Upload className="w-3.5 h-3.5" />
              Pilih Gambar Stempel
              <input
                type="file"
                accept="image/*"
                disabled={!isAdmin}
                onChange={(e) => handleImageUpload(e, 'stampDataUrl')}
                className="hidden"
              />
            </label>
            {form.stampDataUrl && (
              <img
                src={form.stampDataUrl}
                alt="Preview Stempel"
                className="h-14 object-contain border border-slate-100 p-1 rounded"
              />
            )}
          </div>
        </div>

        <div className="border-t border-slate-100 pt-4 flex flex-wrap gap-6 text-sm text-slate-700">
          <label className="inline-flex items-center gap-2">
            <input
              type="checkbox"
              disabled={!isAdmin}
              checked={form.showPhaseOnReport}
              onChange={(e) =>
                setForm({ ...form, showPhaseOnReport: e.target.checked })
              }
            />
            Tampilkan Fase Pembelajaran di Raport
          </label>
          <label className="inline-flex items-center gap-2">
            <input
              type="checkbox"
              disabled={!isAdmin}
              checked={form.showSkkOnReport}
              onChange={(e) =>
                setForm({ ...form, showSkkOnReport: e.target.checked })
              }
            />
            Tampilkan Bobot SKK di Raport
          </label>
          <label className="inline-flex items-center gap-2">
            <input
              type="checkbox"
              disabled={!isAdmin}
              checked={form.showExtracurricularOnReport}
              onChange={(e) =>
                setForm({
                  ...form,
                  showExtracurricularOnReport: e.target.checked,
                })
              }
            />
            Tampilkan Ekstrakurikuler di Raport
          </label>
        </div>

        {isAdmin && (
          <div className="flex justify-end">
            <button
              type="submit"
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#114B32] hover:bg-[#0b3523] text-white text-sm font-semibold rounded-lg"
            >
              <Save className="w-4 h-4" />
              Simpan Identitas Lembaga
            </button>
          </div>
        )}
      </form>
    </div>
  );
};

export const UserManagementView: React.FC = () => {
  const {
    dataset,
    updateDataset,
    persistRecord,
    notify,
    currentUser,
    authMode,
    switchPreviewRole,
  } = useAcademic();

  const isAdmin = currentUser?.role === 'admin';
  const [newEmail, setNewEmail] = useState('');
  const [newName, setNewName] = useState('');
  const [newRole, setNewRole] = useState<UserRole>('guru');

  const handleRoleChange = async (user: UserProfile, role: UserRole) => {
    const updated: UserProfile = {
      ...user,
      role,
      updatedAt: new Date().toISOString(),
    };
    await persistRecord('users', updated);
    updateDataset(
      (prev) => ({
        ...prev,
        users: prev.users.map((u) => (u.uid === user.uid ? updated : u)),
      }),
      {
        action: 'UBAH_PERAN_PENGGUNA',
        entityType: 'users',
        entityId: user.uid,
        detail: `Mengubah peran ${user.email} menjadi ${role}.`,
      }
    );
    notify('success', `Peran ${user.displayName} diperbarui.`);
  };

  const handleAddUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newEmail.trim() || !newName.trim()) return;
    const uid = `usr-${Date.now()}`;
    const record: UserProfile = {
      uid,
      displayName: newName.trim(),
      email: newEmail.trim().toLowerCase(),
      role: newRole,
      active: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    await persistRecord('users', record);
    updateDataset((prev) => ({ ...prev, users: [...prev.users, record] }));
    setNewEmail('');
    setNewName('');
    notify('success', `Pengguna ${record.displayName} ditambahkan.`);
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900">
            Manajemen Pengguna & Hak Akses (RBAC)
          </h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Atur peran Admin, Kepala PKBM, Wali Kelas, dan Guru. Validasi peran ditegakkan melalui Firestore Security Rules.
          </p>
        </div>

        {authMode === 'preview' && (
          <div className="flex items-center gap-2 text-xs">
            <span className="text-slate-600 font-medium">Uji Peran Pratinjau:</span>
            <select
              value={currentUser?.role ?? 'admin'}
              onChange={(e) => switchPreviewRole(e.target.value as UserRole)}
              className="px-2.5 py-1.5 border border-slate-200 rounded-lg bg-white font-semibold"
            >
              <option value="admin">Admin</option>
              <option value="kepala_pkbm">Kepala PKBM</option>
              <option value="wali_kelas">Wali Kelas</option>
              <option value="guru">Guru</option>
            </select>
          </div>
        )}
      </div>

      {isAdmin && (
        <form
          onSubmit={(e) => void handleAddUser(e)}
          className="bg-white border border-slate-200 rounded-xl p-5 grid grid-cols-1 sm:grid-cols-4 gap-3 items-end"
        >
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Nama Lengkap
            </label>
            <input
              required
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Email Akun Google
            </label>
            <input
              required
              type="email"
              value={newEmail}
              onChange={(e) => setNewEmail(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Peran
            </label>
            <select
              value={newRole}
              onChange={(e) => setNewRole(e.target.value as UserRole)}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
            >
              <option value="admin">Admin</option>
              <option value="kepala_pkbm">Kepala PKBM</option>
              <option value="wali_kelas">Wali Kelas</option>
              <option value="guru">Guru</option>
            </select>
          </div>
          <button
            type="submit"
            className="px-4 py-2 bg-[#114B32] hover:bg-[#0b3523] text-white text-sm font-semibold rounded-lg"
          >
            Tambah Pengguna
          </button>
        </form>
      )}

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
            <tr>
              <th className="py-3 px-4">Nama Pengguna</th>
              <th className="py-3 px-4">Email Google</th>
              <th className="py-3 px-4">Peran</th>
              <th className="py-3 px-4">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {dataset.users.map((u) => (
              <tr key={u.uid}>
                <td className="py-3 px-4 font-semibold text-slate-900">
                  {u.displayName}
                </td>
                <td className="py-3 px-4 text-slate-600">{u.email}</td>
                <td className="py-3 px-4">
                  {isAdmin ? (
                    <select
                      value={u.role}
                      onChange={(e) =>
                        void handleRoleChange(u, e.target.value as UserRole)
                      }
                      className="px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg bg-white font-medium"
                    >
                      <option value="admin">Admin</option>
                      <option value="kepala_pkbm">Kepala PKBM</option>
                      <option value="wali_kelas">Wali Kelas</option>
                      <option value="guru">Guru</option>
                    </select>
                  ) : (
                    <span className="uppercase text-xs font-semibold">{u.role}</span>
                  )}
                </td>
                <td className="py-3 px-4 text-xs text-emerald-800 font-medium">
                  {u.active ? 'Aktif' : 'Nonaktif'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export const AppSettingsView: React.FC = () => {
  const { dataset, resetAllPreviewData, authMode, notify } = useAcademic();

  const handleExportJsonBackup = () => {
    const blob = new Blob([JSON.stringify(dataset, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Backup_SIAKAD_PKBM_Muzakki_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    notify('success', 'Cadangan basis data JSON berhasil diunduh.');
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-5">
        <h1 className="text-xl font-bold text-slate-900">Pengaturan Aplikasi & Audit</h1>
        <p className="text-sm text-slate-600 mt-0.5">
          Cadangan data berkala, acuan regulasi pendidikan kesetaraan 2026, serta catatan jejak audit.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-[#114B32]" />
            <h2 className="text-base font-bold text-slate-900">
              Acuan Kebijakan & Standar Penilaian
            </h2>
          </div>
          <ul className="text-xs text-slate-600 space-y-2 list-disc pl-4 leading-relaxed">
            <li>
              <strong>Permendikbudristek Nomor 21 Tahun 2022</strong> tentang Standar Penilaian Pendidikan pada Pendidikan Anak Usia Dini, Jenjang Pendidikan Dasar, dan Jenjang Pendidikan Menengah.
            </li>
            <li>
              <strong>Permendikbudristek Nomor 12 Tahun 2024</strong> tentang Kurikulum, sebagaimana diubah dengan <strong>Permendikdasmen Nomor 13 Tahun 2025</strong> (penyesuaian struktur kokurikuler dan pendidikan kesetaraan).
            </li>
            <li>
              <strong>Permendikdasmen Nomor 1 Tahun 2026</strong> tentang Standar Proses.
            </li>
            <li>
              Format raport dapat disesuaikan sewaktu-waktu melalui menu Pengaturan Lembaga dan Kurikulum tanpa mengubah kode aplikasi.
            </li>
          </ul>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <h2 className="text-base font-bold text-slate-900">
            Cadangan Data & Pemeliharaan
          </h2>
          <p className="text-xs text-slate-600">
            Unduh salinan lengkap seluruh data peserta didik, guru, nilai, dan arsip raport dalam format JSON untuk pencadangan berkala lembaga.
          </p>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={handleExportJsonBackup}
              className="inline-flex items-center gap-2 px-4 py-2 bg-[#114B32] hover:bg-[#0b3523] text-white text-xs font-semibold rounded-lg"
            >
              <Download className="w-4 h-4" />
              Unduh Backup JSON
            </button>
            {authMode === 'preview' && (
              <button
                type="button"
                onClick={resetAllPreviewData}
                className="inline-flex items-center gap-2 px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-medium rounded-lg"
              >
                <RotateCcw className="w-4 h-4" />
                Reset Data Pratinjau
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="p-4 border-b border-slate-200">
          <h2 className="text-sm font-bold text-slate-900">
            Log Aktivitas & Audit Sistem Terbaru
          </h2>
        </div>
        <div className="max-h-72 overflow-y-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 border-b border-slate-200 font-semibold text-slate-600">
              <tr>
                <th className="py-2.5 px-4">Waktu</th>
                <th className="py-2.5 px-4">Pelaku</th>
                <th className="py-2.5 px-4">Aksi</th>
                <th className="py-2.5 px-4">Rincian</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {dataset.auditLogs.slice(0, 25).map((log) => (
                <tr key={log.id}>
                  <td className="py-2.5 px-4 font-mono text-slate-500 whitespace-nowrap">
                    {new Date(log.createdAt).toLocaleString('id-ID')}
                  </td>
                  <td className="py-2.5 px-4 font-medium text-slate-800">
                    {log.actorName}
                  </td>
                  <td className="py-2.5 px-4 font-mono text-[#114B32]">
                    {log.action}
                  </td>
                  <td className="py-2.5 px-4 text-slate-600">{log.detail}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
