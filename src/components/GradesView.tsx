import React, { useMemo, useRef, useState } from 'react';
import { FileSpreadsheet, History, Lock, Save, Upload } from 'lucide-react';
import { useAcademic } from '../context/AcademicContext';
import type { GradeRecord } from '../types/academic';
import { computeWeightedScore, resolvePredicate } from '../utils/academicRules';
import { downloadGradeTemplateExcel, parseGradesFile } from '../utils/excelHelper';

export const GradesView: React.FC = () => {
  const {
    dataset,
    selectedAcademicYearId,
    updateDataset,
    persistRecord,
    notify,
    currentUser,
  } = useAcademic();

  const [programId, setProgramId] = useState('prog-b');
  const [classId, setClassId] = useState('cls-7');
  const classSubjects = useMemo(
    () =>
      dataset.subjects
        .filter((s) => s.programId === programId && s.classId === classId)
        .sort((a, b) => a.displayOrder - b.displayOrder),
    [dataset.subjects, programId, classId]
  );

  const [subjectId, setSubjectId] = useState<string>(classSubjects[0]?.id ?? '');
  const [showHistory, setShowHistory] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const effectiveSubjectId =
    classSubjects.find((s) => s.id === subjectId)?.id ?? classSubjects[0]?.id ?? '';
  const selectedSubject = classSubjects.find((s) => s.id === effectiveSubjectId);
  const subjectTeacher = dataset.teachers.find(
    (t) => t.id === selectedSubject?.teacherId
  );

  const curriculum = dataset.curriculumSettings.find(
    (c) => c.programId === programId
  );

  const studentsInClass = useMemo(
    () => dataset.students.filter((s) => s.classId === classId),
    [dataset.students, classId]
  );

  const activeAy = dataset.academicYears.find(
    (y) => y.id === selectedAcademicYearId
  );

  const [draftRows, setDraftRows] = useState<Record<string, Partial<GradeRecord>>>(
    {}
  );

  const getRowValues = (studentId: string): GradeRecord => {
    const existing = dataset.grades.find(
      (g) =>
        g.studentId === studentId &&
        g.subjectId === effectiveSubjectId &&
        g.academicYearId === selectedAcademicYearId
    );
    const localPatch = draftRows[studentId] ?? {};
    const merged = {
      formative: localPatch.formative ?? existing?.formative ?? 0,
      summative: localPatch.summative ?? existing?.summative ?? 0,
      assignments: localPatch.assignments ?? existing?.assignments ?? 0,
      practice: localPatch.practice ?? existing?.practice ?? 0,
      project: localPatch.project ?? existing?.project ?? 0,
      finalAssessment: localPatch.finalAssessment ?? existing?.finalAssessment ?? 0,
      competencyDescription:
        localPatch.competencyDescription ??
        existing?.competencyDescription ??
        '',
    };

    const weights = curriculum?.weights ?? {
      formative: 20,
      summative: 25,
      assignments: 15,
      practice: 15,
      project: 15,
      finalAssessment: 10,
    };
    const finalScore = computeWeightedScore(merged, weights);
    const predicate = curriculum
      ? resolvePredicate(finalScore, curriculum.predicates)
      : '-';

    return {
      id: existing?.id ?? `grd_${studentId}_${effectiveSubjectId}_${selectedAcademicYearId}`,
      studentId,
      subjectId: effectiveSubjectId,
      classId,
      academicYearId: selectedAcademicYearId,
      ...merged,
      finalScore,
      predicate,
      updatedBy: currentUser?.displayName ?? 'Guru',
      updatedAt: new Date().toISOString(),
    };
  };

  const handleFieldChange = (
    studentId: string,
    field: keyof GradeRecord,
    value: string | number
  ) => {
    setDraftRows((prev) => ({
      ...prev,
      [studentId]: {
        ...prev[studentId],
        [field]: value,
      },
    }));
  };

  const isStudentLocked = (studentId: string) => {
    const rc = dataset.reportCards.find(
      (r) => r.studentId === studentId && r.academicYearId === selectedAcademicYearId
    );
    return Boolean(rc?.locked);
  };

  const handleSaveAll = async () => {
    if (!effectiveSubjectId) return;
    const recordsToSave: GradeRecord[] = [];
    let lockedSkipped = 0;

    for (const stu of studentsInClass) {
      if (isStudentLocked(stu.id)) {
        lockedSkipped++;
        continue;
      }
      recordsToSave.push(getRowValues(stu.id));
    }

    for (const rec of recordsToSave) {
      await persistRecord('grades', rec);
    }

    updateDataset(
      (prev) => {
        const remaining = prev.grades.filter(
          (g) => !recordsToSave.some((r) => r.id === g.id)
        );
        return {
          ...prev,
          grades: [...remaining, ...recordsToSave],
        };
      },
      {
        action: 'SIMPAN_NILAI',
        entityType: 'grades',
        entityId: effectiveSubjectId,
        detail: `Menyimpan nilai ${selectedSubject?.name ?? ''} kelas ${classId} (${recordsToSave.length} siswa).`,
      }
    );

    setDraftRows({});
    notify(
      'success',
      `Nilai ${selectedSubject?.name ?? ''} tersimpan untuk ${recordsToSave.length} siswa.${
        lockedSkipped > 0
          ? ` ${lockedSkipped} siswa dilewati karena raport sudah dikunci (Final).`
          : ''
      }`
    );
  };

  const handleImportGrades = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const rows = await parseGradesFile(file);
      const nextDrafts: Record<string, Partial<GradeRecord>> = { ...draftRows };
      let matched = 0;

      for (const row of rows) {
        const stu = studentsInClass.find((s) => s.nis === row.nis);
        if (!stu || isStudentLocked(stu.id)) continue;
        nextDrafts[stu.id] = {
          formative: row.formative,
          summative: row.summative,
          assignments: row.assignments,
          practice: row.practice,
          project: row.project,
          finalAssessment: row.finalAssessment,
          competencyDescription: row.competencyDescription,
        };
        matched++;
      }

      setDraftRows(nextDrafts);
      notify(
        'info',
        `Berhasil membaca ${matched} baris nilai dari Excel. Klik "Simpan Semua Nilai" untuk menyimpan ke database.`
      );
    } catch {
      notify('error', 'Gagal membaca file nilai Excel.');
    } finally {
      e.target.value = '';
    }
  };

  const gradeAuditLogs = dataset.auditLogs.filter((l) => l.entityType === 'grades');

  return (
    <div className="space-y-5">
      <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900">
            Input Nilai & Deskripsi Capaian
          </h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Periode: {activeAy?.label} · Semester {activeAy?.semester} · Perhitungan otomatis mengikuti bobot kurikulum paket.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept=".xlsx,.xls,.csv"
            onChange={(e) => void handleImportGrades(e)}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => downloadGradeTemplateExcel(studentsInClass, selectedSubject)}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg whitespace-nowrap"
          >
            <FileSpreadsheet className="w-4 h-4" />
            Template Nilai
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg whitespace-nowrap"
          >
            <Upload className="w-4 h-4" />
            Import Excel
          </button>
          <button
            type="button"
            onClick={() => setShowHistory((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg whitespace-nowrap"
          >
            <History className="w-4 h-4" />
            Riwayat Perubahan
          </button>
          <button
            type="button"
            onClick={() => void handleSaveAll()}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#114B32] hover:bg-[#0b3523] rounded-lg whitespace-nowrap"
          >
            <Save className="w-4 h-4" />
            Simpan Semua Nilai
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 grid grid-cols-1 md:grid-cols-4 gap-3">
        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">
            Program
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
                {p.name}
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
            {dataset.classes
              .filter((c) => c.programId === programId)
              .map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.phase})
                </option>
              ))}
          </select>
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">
            Mata Pelajaran
          </label>
          <select
            value={effectiveSubjectId}
            onChange={(e) => setSubjectId(e.target.value)}
            className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
          >
            {classSubjects.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} ({s.code})
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">
            Guru Pengampu
          </label>
          <div className="px-3 py-2 text-sm border border-slate-200 rounded-lg bg-slate-50 text-slate-700 truncate">
            {subjectTeacher?.fullName ?? 'Belum ditetapkan'}
          </div>
        </div>
      </div>

      {/* Grade Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 border-b border-slate-200 font-semibold text-slate-600">
              <tr>
                <th className="py-3 px-3">Peserta Didik</th>
                <th className="py-3 px-2 w-16 text-center">Formatif</th>
                <th className="py-3 px-2 w-16 text-center">Sumatif</th>
                <th className="py-3 px-2 w-16 text-center">Tugas</th>
                <th className="py-3 px-2 w-16 text-center">Praktik</th>
                <th className="py-3 px-2 w-16 text-center">Proyek</th>
                <th className="py-3 px-2 w-16 text-center">Akhir</th>
                <th className="py-3 px-2 w-16 text-center">Nilai</th>
                <th className="py-3 px-2 w-14 text-center">Pred.</th>
                <th className="py-3 px-3 min-w-[260px]">Deskripsi Capaian (Input Guru)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {studentsInClass.length === 0 ? (
                <tr>
                  <td colSpan={10} className="py-8 text-center text-sm text-slate-500">
                    Belum ada peserta didik di kelas ini.
                  </td>
                </tr>
              ) : (
                studentsInClass.map((stu) => {
                  const row = getRowValues(stu.id);
                  const locked = isStudentLocked(stu.id);
                  return (
                    <tr key={stu.id} className="align-top hover:bg-slate-50/70">
                      <td className="py-3 px-3">
                        <div className="font-semibold text-slate-900 flex items-center gap-1.5">
                          {stu.fullName}
                          {locked && (
                            <Lock
                              className="w-3.5 h-3.5 text-amber-700"
                              aria-label="Raport Final Terkunci"
                            />
                          )}
                        </div>
                        <div className="font-mono text-[11px] text-slate-500">
                          NIS: {stu.nis}
                        </div>
                      </td>
                      {(
                        [
                          'formative',
                          'summative',
                          'assignments',
                          'practice',
                          'project',
                          'finalAssessment',
                        ] as const
                      ).map((field) => (
                        <td key={field} className="py-2.5 px-1.5">
                          <input
                            type="number"
                            min={0}
                            max={100}
                            disabled={locked}
                            value={row[field]}
                            onChange={(e) =>
                              handleFieldChange(
                                stu.id,
                                field,
                                Math.max(0, Math.min(100, Number(e.target.value)))
                              )
                            }
                            aria-label={`${field} ${stu.fullName}`}
                            className="w-16 px-2 py-1.5 text-center border border-slate-200 rounded tabular-nums disabled:bg-slate-100"
                          />
                        </td>
                      ))}
                      <td className="py-3 px-2 text-center font-bold text-[#114B32] tabular-nums text-sm">
                        {row.finalScore}
                      </td>
                      <td className="py-3 px-2 text-center font-semibold text-slate-800">
                        {row.predicate}
                      </td>
                      <td className="py-2.5 px-3">
                        <textarea
                          rows={3}
                          disabled={locked}
                          value={row.competencyDescription}
                          onChange={(e) =>
                            handleFieldChange(
                              stu.id,
                              'competencyDescription',
                              e.target.value
                            )
                          }
                          placeholder="Tuliskan capaian yang sudah dikuasai, berkembang, dan perlu ditingkatkan..."
                          className="w-full px-2.5 py-1.5 text-xs border border-slate-200 rounded-md disabled:bg-slate-100"
                        />
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showHistory && (
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
          <h2 className="text-sm font-bold text-slate-900">
            Riwayat Perubahan Nilai
          </h2>
          {gradeAuditLogs.length === 0 ? (
            <p className="text-xs text-slate-500">
              Belum ada catatan perubahan nilai pada sesi ini.
            </p>
          ) : (
            <ul className="divide-y divide-slate-100 text-xs">
              {gradeAuditLogs.slice(0, 15).map((log) => (
                <li key={log.id} className="py-2 flex justify-between gap-4">
                  <span className="text-slate-700">
                    <span className="font-semibold">{log.actorName}</span> · {log.detail}
                  </span>
                  <span className="text-slate-400 font-mono shrink-0">
                    {new Date(log.createdAt).toLocaleString('id-ID')}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
};
