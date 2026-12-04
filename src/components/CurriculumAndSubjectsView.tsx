import React, { useMemo, useState } from 'react';
import { Edit3, Plus, Save, Trash2 } from 'lucide-react';
import { useAcademic } from '../context/AcademicContext';
import type { CurriculumSetting, Subject, SubjectGroup } from '../types/academic';
import { ConfirmDialog } from './ConfirmDialog';

const GROUP_LABELS: Record<SubjectGroup, string> = {
  struktur_kurikulum: 'Struktur Kurikulum Utama',
  muatan_lokal: 'Muatan Lokal',
  pemberdayaan: 'Pemberdayaan',
  keterampilan: 'Keterampilan',
  kokurikuler: 'Kokurikuler',
  ekstrakurikuler: 'Ekstrakurikuler',
};

export const CurriculumView: React.FC = () => {
  const { dataset, updateDataset, persistRecord, notify, currentUser } = useAcademic();
  const isAdmin = currentUser?.role === 'admin';
  const [selectedProgramId, setSelectedProgramId] = useState('prog-a');

  const setting: CurriculumSetting | undefined = dataset.curriculumSettings.find(
    (c) => c.programId === selectedProgramId
  );

  const [draft, setDraft] = useState<CurriculumSetting | null>(setting ?? null);

  const syncProgram = (progId: string) => {
    setSelectedProgramId(progId);
    const found = dataset.curriculumSettings.find((c) => c.programId === progId);
    setDraft(found ?? null);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft) return;
    await persistRecord('curriculum_settings', draft);
    updateDataset(
      (prev) => ({
        ...prev,
        curriculumSettings: prev.curriculumSettings.map((c) =>
          c.id === draft.id ? draft : c
        ),
      }),
      {
        action: 'UBAH_KURIKULUM',
        entityType: 'curriculum_settings',
        entityId: draft.id,
        detail: `Memperbarui bobot dan skala penilaian ${draft.curriculumName}.`,
      }
    );
    notify('success', 'Konfigurasi kurikulum & penilaian berhasil disimpan.');
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900">
            Pengaturan Kurikulum & Skala Penilaian
          </h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Setiap program paket memiliki pengaturan bobot, KKTP, predikat, dan skala penilaian sendiri.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
          {dataset.programs.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => syncProgram(p.id)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                selectedProgramId === p.id
                  ? 'bg-white text-[#114B32] shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {p.name}
            </button>
          ))}
        </div>
      </div>

      {draft && (
        <form
          onSubmit={(e) => void handleSave(e)}
          className="bg-white border border-slate-200 rounded-xl p-6 space-y-6"
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Nama Kurikulum Program
              </label>
              <input
                disabled={!isAdmin}
                type="text"
                value={draft.curriculumName}
                onChange={(e) =>
                  setDraft({ ...draft, curriculumName: e.target.value })
                }
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Acuan Regulasi Pendidikan
              </label>
              <input
                disabled={!isAdmin}
                type="text"
                value={draft.regulationRef}
                onChange={(e) =>
                  setDraft({ ...draft, regulationRef: e.target.value })
                }
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Ambang Ketercapaian Tujuan Pembelajaran (KKTP)
              </label>
              <input
                disabled={!isAdmin}
                type="number"
                value={draft.kktpThreshold}
                onChange={(e) =>
                  setDraft({ ...draft, kktpThreshold: Number(e.target.value) })
                }
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg tabular-nums"
              />
            </div>
            <div className="flex items-center gap-6 pt-5">
              <label className="inline-flex items-center gap-2 text-sm text-slate-700">
                <input
                  disabled={!isAdmin}
                  type="checkbox"
                  checked={draft.useNumericScore}
                  onChange={(e) =>
                    setDraft({ ...draft, useNumericScore: e.target.checked })
                  }
                />
                Tampilkan Nilai Angka di Raport
              </label>
              <label className="inline-flex items-center gap-2 text-sm text-slate-700">
                <input
                  disabled={!isAdmin}
                  type="checkbox"
                  checked={draft.usePredicate}
                  onChange={(e) =>
                    setDraft({ ...draft, usePredicate: e.target.checked })
                  }
                />
                Tampilkan Predikat di Raport
              </label>
            </div>
          </div>

          <div className="border-t border-slate-100 pt-4">
            <h2 className="text-sm font-bold text-slate-900 mb-3">
              Bobot Komponen Penilaian (%)
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
              {(
                [
                  ['formative', 'Formatif'],
                  ['summative', 'Sumatif'],
                  ['assignments', 'Tugas'],
                  ['practice', 'Praktik'],
                  ['project', 'Proyek'],
                  ['finalAssessment', 'Asesmen Akhir'],
                ] as const
              ).map(([key, label]) => (
                <div key={key}>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    {label}
                  </label>
                  <input
                    disabled={!isAdmin}
                    type="number"
                    min={0}
                    max={100}
                    value={draft.weights[key]}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        weights: {
                          ...draft.weights,
                          [key]: Number(e.target.value),
                        },
                      })
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg tabular-nums"
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="border-t border-slate-100 pt-4">
            <h2 className="text-sm font-bold text-slate-900 mb-3">
              Konfigurasi Rentang Predikat
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {draft.predicates.map((p, idx) => (
                <div key={idx} className="border border-slate-200 rounded-lg p-3 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[#114B32]">
                      Predikat {p.label}
                    </span>
                  </div>
                  <div className="flex gap-2">
                    <input
                      disabled={!isAdmin}
                      type="number"
                      step="0.1"
                      value={p.minScore}
                      onChange={(e) => {
                        const next = [...draft.predicates];
                        next[idx] = { ...p, minScore: Number(e.target.value) };
                        setDraft({ ...draft, predicates: next });
                      }}
                      className="w-1/2 px-2 py-1 text-xs border border-slate-200 rounded tabular-nums"
                    />
                    <input
                      disabled={!isAdmin}
                      type="number"
                      step="0.1"
                      value={p.maxScore}
                      onChange={(e) => {
                        const next = [...draft.predicates];
                        next[idx] = { ...p, maxScore: Number(e.target.value) };
                        setDraft({ ...draft, predicates: next });
                      }}
                      className="w-1/2 px-2 py-1 text-xs border border-slate-200 rounded tabular-nums"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {isAdmin && (
            <div className="flex justify-end pt-2">
              <button
                type="submit"
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#114B32] hover:bg-[#0b3523] text-white text-sm font-semibold rounded-lg"
              >
                <Save className="w-4 h-4" />
                Simpan Konfigurasi Kurikulum
              </button>
            </div>
          )}
        </form>
      )}
    </div>
  );
};

export const SubjectsView: React.FC<{ mode?: 'subjects' | 'outcomes' }> = ({
  mode = 'subjects',
}) => {
  const { dataset, updateDataset, persistRecord, removeRecord, notify, currentUser } =
    useAcademic();
  const isAdmin = currentUser?.role === 'admin';

  const [programId, setProgramId] = useState('prog-b');
  const [classId, setClassId] = useState('cls-7');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingSubject, setEditingSubject] = useState<Subject | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Subject | null>(null);

  const [form, setForm] = useState({
    code: '',
    name: '',
    group: 'struktur_kurikulum' as SubjectGroup,
    skk: 2,
    teacherId: '',
    displayOrder: 1,
    learningOutcome: '',
    learningObjectivesText: '',
  });

  const programClasses = useMemo(
    () => dataset.classes.filter((c) => c.programId === programId),
    [dataset.classes, programId]
  );

  const subjects = useMemo(
    () =>
      dataset.subjects
        .filter((s) => s.programId === programId && s.classId === classId)
        .sort((a, b) => a.displayOrder - b.displayOrder),
    [dataset.subjects, programId, classId]
  );

  const openModal = (sub?: Subject) => {
    const cls = dataset.classes.find((c) => c.id === classId);
    if (sub) {
      setEditingSubject(sub);
      setForm({
        code: sub.code,
        name: sub.name,
        group: sub.group,
        skk: sub.skk,
        teacherId: sub.teacherId ?? '',
        displayOrder: sub.displayOrder,
        learningOutcome: sub.learningOutcome,
        learningObjectivesText: sub.learningObjectives.join('\n'),
      });
    } else {
      setEditingSubject(null);
      setForm({
        code: '',
        name: '',
        group: 'struktur_kurikulum',
        skk: 2,
        teacherId: '',
        displayOrder: subjects.length + 1,
        learningOutcome: `Capaian pembelajaran ${cls?.phase ?? ''}`,
        learningObjectivesText: '',
      });
    }
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const cls = dataset.classes.find((c) => c.id === classId);
    const record: Subject = {
      id: editingSubject?.id ?? `sub-${classId}-${Date.now()}`,
      programId,
      classId,
      code: form.code.trim() || `MP-${subjects.length + 1}`,
      name: form.name.trim(),
      group: form.group,
      phase: cls?.phase ?? 'Fase D',
      skk: Number(form.skk) || 2,
      teacherId: form.teacherId || undefined,
      displayOrder: Number(form.displayOrder) || 1,
      learningOutcome: form.learningOutcome.trim(),
      learningObjectives: form.learningObjectivesText
        .split('\n')
        .map((x) => x.trim())
        .filter(Boolean),
    };

    await persistRecord('subjects', record);
    updateDataset(
      (prev) => ({
        ...prev,
        subjects: editingSubject
          ? prev.subjects.map((s) => (s.id === record.id ? record : s))
          : [...prev.subjects, record],
      }),
      {
        action: editingSubject ? 'UBAH_MAPEL' : 'TAMBAH_MAPEL',
        entityType: 'subjects',
        entityId: record.id,
        detail: `${editingSubject ? 'Memperbarui' : 'Menambahkan'} mata pelajaran ${record.name}.`,
      }
    );
    notify('success', `Mata pelajaran ${record.name} berhasil disimpan.`);
    setModalOpen(false);
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    await removeRecord('subjects', deleteTarget.id);
    updateDataset(
      (prev) => ({
        ...prev,
        subjects: prev.subjects.filter((s) => s.id !== deleteTarget.id),
      }),
      {
        action: 'HAPUS_MAPEL',
        entityType: 'subjects',
        entityId: deleteTarget.id,
        detail: `Menghapus mata pelajaran ${deleteTarget.name}.`,
      }
    );
    notify('success', `Mata pelajaran ${deleteTarget.name} dihapus.`);
    setDeleteTarget(null);
  };

  return (
    <div className="space-y-5">
      <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900">
            {mode === 'outcomes'
              ? 'Capaian Pembelajaran (CP) & Tujuan Pembelajaran (TP)'
              : 'Mata Pelajaran per Program & Kelas'}
          </h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Struktur mata pelajaran fleksibel dan terpisah untuk setiap paket serta tingkat kelas.
          </p>
        </div>
        {isAdmin && (
          <button
            type="button"
            onClick={() => openModal()}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#114B32] hover:bg-[#0b3523] text-white text-xs font-semibold rounded-lg whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            Tambah Mata Pelajaran
          </button>
        )}
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">
            Program Pendidikan
          </label>
          <select
            value={programId}
            onChange={(e) => {
              const pId = e.target.value;
              setProgramId(pId);
              const firstCls = dataset.classes.find((c) => c.programId === pId);
              if (firstCls) setClassId(firstCls.id);
            }}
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
          <label className="block text-xs font-medium text-slate-600 mb-1">
            Kelas
          </label>
          <select
            value={classId}
            onChange={(e) => setClassId(e.target.value)}
            className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
          >
            {programClasses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} ({c.phase})
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
              <tr>
                <th className="py-3 px-4">Urutan</th>
                <th className="py-3 px-4">Kode & Mata Pelajaran</th>
                <th className="py-3 px-4">Kelompok & SKK</th>
                <th className="py-3 px-4">Guru Pengampu</th>
                <th className="py-3 px-4">Capaian & Tujuan Pembelajaran</th>
                {isAdmin && <th className="py-3 px-4 text-right">Aksi</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {subjects.map((sub) => {
                const teacher = dataset.teachers.find((t) => t.id === sub.teacherId);
                return (
                  <tr key={sub.id} className="hover:bg-slate-50/70 align-top">
                    <td className="py-3 px-4 tabular-nums font-medium text-slate-700">
                      {sub.displayOrder}
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-900">{sub.name}</div>
                      <div className="text-xs font-mono text-slate-500">
                        {sub.code} · {sub.phase}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-700">
                      <div>{GROUP_LABELS[sub.group]}</div>
                      <div className="text-slate-500 tabular-nums">{sub.skk} SKK</div>
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-700">
                      {teacher?.fullName ?? 'Belum ditetapkan'}
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600 max-w-md space-y-1">
                      <p className="text-slate-800">{sub.learningOutcome}</p>
                      {sub.learningObjectives.length > 0 && (
                        <ul className="list-disc pl-4 text-slate-500">
                          {sub.learningObjectives.map((tp, i) => (
                            <li key={i}>{tp}</li>
                          ))}
                        </ul>
                      )}
                    </td>
                    {isAdmin && (
                      <td className="py-3 px-4 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openModal(sub)}
                            aria-label={`Edit ${sub.name}`}
                            className="p-1.5 text-slate-600 hover:text-[#114B32] hover:bg-slate-100 rounded-md"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(sub)}
                            aria-label={`Hapus ${sub.name}`}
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
              {editingSubject ? 'Edit Mata Pelajaran' : 'Tambah Mata Pelajaran'}
            </h2>
            <form onSubmit={(e) => void handleSave(e)} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Kode Mata Pelajaran
                  </label>
                  <input
                    required
                    type="text"
                    value={form.code}
                    onChange={(e) => setForm({ ...form, code: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Urutan di Raport
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={form.displayOrder}
                    onChange={(e) =>
                      setForm({ ...form, displayOrder: Number(e.target.value) })
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Nama Mata Pelajaran *
                  </label>
                  <input
                    required
                    type="text"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Kelompok
                  </label>
                  <select
                    value={form.group}
                    onChange={(e) =>
                      setForm({ ...form, group: e.target.value as SubjectGroup })
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
                  >
                    {Object.entries(GROUP_LABELS).map(([val, lbl]) => (
                      <option key={val} value={val}>
                        {lbl}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    SKK & Guru Pengampu
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="number"
                      min={1}
                      max={10}
                      value={form.skk}
                      onChange={(e) =>
                        setForm({ ...form, skk: Number(e.target.value) })
                      }
                      className="w-20 px-3 py-2 text-sm border border-slate-200 rounded-lg"
                    />
                    <select
                      value={form.teacherId}
                      onChange={(e) =>
                        setForm({ ...form, teacherId: e.target.value })
                      }
                      className="flex-1 px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
                    >
                      <option value="">-- Guru Pengampu --</option>
                      {dataset.teachers.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.fullName}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Capaian Pembelajaran (CP)
                  </label>
                  <textarea
                    rows={2}
                    value={form.learningOutcome}
                    onChange={(e) =>
                      setForm({ ...form, learningOutcome: e.target.value })
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Tujuan Pembelajaran (1 baris per tujuan)
                  </label>
                  <textarea
                    rows={3}
                    value={form.learningObjectivesText}
                    onChange={(e) =>
                      setForm({ ...form, learningObjectivesText: e.target.value })
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                  />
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
                  Simpan Mata Pelajaran
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Hapus Mata Pelajaran?"
        description={`Hapus ${deleteTarget?.name ?? ''} dari struktur kelas ini?`}
        confirmLabel="Hapus"
        onConfirm={() => void handleDelete()}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};
