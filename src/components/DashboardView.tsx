import React, { useMemo, useState } from 'react';
import { BookOpen, CheckCircle2, FileText, GraduationCap, Users } from 'lucide-react';
import { useAcademic } from '../context/AcademicContext';
import { countReportStatuses } from '../utils/academicRules';

export const DashboardView: React.FC = () => {
  const { dataset, selectedAcademicYearId, setSelectedAcademicYearId, setActiveMenu } =
    useAcademic();

  const [filterProgramId, setFilterProgramId] = useState<string>('ALL');
  const [filterClassId, setFilterClassId] = useState<string>('ALL');

  const activeYear =
    dataset.academicYears.find((y) => y.id === selectedAcademicYearId) ??
    dataset.academicYears[0];

  const availableSemesters = useMemo(
    () =>
      dataset.academicYears.filter((y) =>
        activeYear ? y.label === activeYear.label : true
      ),
    [dataset.academicYears, activeYear]
  );

  const filteredStudents = useMemo(() => {
    return dataset.students.filter((s) => {
      if (filterProgramId !== 'ALL' && s.programId !== filterProgramId) return false;
      if (filterClassId !== 'ALL' && s.classId !== filterClassId) return false;
      return true;
    });
  }, [dataset.students, filterProgramId, filterClassId]);

  const totalPaketA = dataset.students.filter((s) => s.programId === 'prog-a').length;
  const totalPaketB = dataset.students.filter((s) => s.programId === 'prog-b').length;
  const totalPaketC = dataset.students.filter((s) => s.programId === 'prog-c').length;
  const activeTeachers = dataset.teachers.filter((t) => t.status === 'Aktif').length;

  const reportStats = useMemo(
    () =>
      countReportStatuses(
        filteredStudents,
        dataset.reportCards,
        selectedAcademicYearId
      ),
    [filteredStudents, dataset.reportCards, selectedAcademicYearId]
  );

  const studentsByClass = useMemo(() => {
    return dataset.classes
      .filter((c) => filterProgramId === 'ALL' || c.programId === filterProgramId)
      .map((c) => ({
        id: c.id,
        name: c.name,
        programName:
          dataset.programs.find((p) => p.id === c.programId)?.name ?? '',
        count: dataset.students.filter((s) => s.classId === c.id).length,
      }));
  }, [dataset.classes, dataset.programs, dataset.students, filterProgramId]);

  const maxClassCount = Math.max(1, ...studentsByClass.map((item) => item.count));
  const maxPaketCount = Math.max(1, totalPaketA, totalPaketB, totalPaketC);
  const totalReportPool = Math.max(
    1,
    reportStats.completed + reportStats.pending + reportStats.draft
  );

  return (
    <div className="space-y-6">
      {/* Institutional Welcome Banner */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 bg-white border border-slate-200 rounded-lg p-1.5 flex items-center justify-center shrink-0">
            <img
              src={dataset.institution.logoPath}
              alt={`Logo ${dataset.institution.displayName}`}
              referrerPolicy="no-referrer"
              className="w-full h-full object-contain"
            />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900">
              {dataset.institution.displayName}
            </h1>
            <p className="text-sm text-slate-600 mt-0.5">
              {dataset.institution.address}
            </p>
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mt-1">
              <span>Kepala PKBM: {dataset.institution.principalName}</span>
              <span aria-hidden="true">·</span>
              <span>HP. {dataset.institution.phone}</span>
              {dataset.institution.npsn && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>NPSN: {dataset.institution.npsn}</span>
                </>
              )}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveMenu('print_report')}
            className="px-4 py-2 bg-[#114B32] hover:bg-[#0b3523] text-white text-sm font-semibold rounded-lg transition-colors whitespace-nowrap"
          >
            Buka Cetak Raport
          </button>
          <button
            type="button"
            onClick={() => setActiveMenu('students')}
            className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 text-sm font-medium rounded-lg transition-colors whitespace-nowrap"
          >
            Kelola Peserta Didik
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">
            Tahun Pelajaran
          </label>
          <select
            value={activeYear?.label ?? '2026/2027'}
            onChange={(e) => {
              const match = dataset.academicYears.find(
                (y) => y.label === e.target.value
              );
              if (match) setSelectedAcademicYearId(match.id);
            }}
            className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white text-slate-900"
          >
            {Array.from(new Set(dataset.academicYears.map((y) => y.label))).map(
              (lbl) => (
                <option key={lbl} value={lbl}>
                  {lbl}
                </option>
              )
            )}
          </select>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">
            Semester
          </label>
          <select
            value={selectedAcademicYearId}
            onChange={(e) => setSelectedAcademicYearId(e.target.value)}
            className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white text-slate-900"
          >
            {availableSemesters.map((ay) => (
              <option key={ay.id} value={ay.id}>
                Semester {ay.semester} ({ay.status})
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">
            Program Pendidikan
          </label>
          <select
            value={filterProgramId}
            onChange={(e) => {
              setFilterProgramId(e.target.value);
              setFilterClassId('ALL');
            }}
            className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white text-slate-900"
          >
            <option value="ALL">Semua Paket (A, B, C)</option>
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
            value={filterClassId}
            onChange={(e) => setFilterClassId(e.target.value)}
            className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white text-slate-900"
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
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-2">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-medium">Total Peserta Didik</span>
            <Users className="w-4 h-4 text-[#114B32]" />
          </div>
          <p className="text-2xl font-bold text-slate-900 tabular-nums">
            {dataset.students.length}
          </p>
          <p className="text-xs text-slate-500 whitespace-nowrap">
            A: {totalPaketA} · B: {totalPaketB} · C: {totalPaketC} siswa
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-2">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-medium">Total Tutor / Guru</span>
            <GraduationCap className="w-4 h-4 text-[#114B32]" />
          </div>
          <p className="text-2xl font-bold text-slate-900 tabular-nums">
            {activeTeachers}
          </p>
          <p className="text-xs text-slate-500">
            Terdaftar: {dataset.teachers.length} pendidik
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-2">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-medium">Total Rombongan Kelas</span>
            <BookOpen className="w-4 h-4 text-[#114B32]" />
          </div>
          <p className="text-2xl font-bold text-slate-900 tabular-nums">
            {dataset.classes.length}
          </p>
          <p className="text-xs text-slate-500 whitespace-nowrap">
            Kls 4–6 · 7–9 · 10–12
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-2">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-medium">Raport Selesai / Disetujui</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-700" />
          </div>
          <p className="text-2xl font-bold text-emerald-800 tabular-nums">
            {reportStats.completed}
          </p>
          <p className="text-xs text-slate-500">
            Siap cetak & arsip ({activeYear?.semester} {activeYear?.label})
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-2">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-medium">Belum Selesai & Draft</span>
            <FileText className="w-4 h-4 text-[#B8860B]" />
          </div>
          <p className="text-2xl font-bold text-slate-900 tabular-nums">
            {reportStats.pending + reportStats.draft}
          </p>
          <p className="text-xs text-slate-500">
            Diperiksa: {reportStats.pending} · Draft/Revisi: {reportStats.draft}
          </p>
        </div>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Chart 1: Students per Paket & Comparison */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Perbandingan Peserta Didik per Paket
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Distribusi Paket A (SD), Paket B (SMP), dan Paket C (SMA)
            </p>
          </div>
          <div className="space-y-3 pt-2">
            {[
              { label: 'Paket A (Setara SD)', count: totalPaketA, color: 'bg-[#114B32]' },
              { label: 'Paket B (Setara SMP)', count: totalPaketB, color: 'bg-[#1F6E4A]' },
              { label: 'Paket C (Setara SMA)', count: totalPaketC, color: 'bg-[#B8860B]' },
            ].map((row) => (
              <div key={row.label} className="space-y-1">
                <div className="flex justify-between text-xs font-medium text-slate-700">
                  <span>{row.label}</span>
                  <span className="tabular-nums font-semibold">{row.count} siswa</span>
                </div>
                <div className="h-3 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className={`h-full ${row.color} rounded-full transition-all`}
                    style={{ width: `${Math.round((row.count / maxPaketCount) * 100)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Chart 2: Students per Class */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Jumlah Peserta Didik per Kelas
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Sebaran kelas sesuai filter program pendidikan
            </p>
          </div>
          <div className="space-y-2.5 max-h-56 overflow-y-auto pr-1">
            {studentsByClass.map((cls) => (
              <div key={cls.id} className="flex items-center gap-3">
                <span className="text-xs font-medium text-slate-700 w-28 truncate">
                  {cls.programName} · {cls.name}
                </span>
                <div className="flex-1 h-2.5 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-[#114B32] rounded-full"
                    style={{ width: `${Math.round((cls.count / maxClassCount) * 100)}%` }}
                  />
                </div>
                <span className="text-xs font-semibold text-slate-800 tabular-nums w-8 text-right">
                  {cls.count}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Chart 3: Report Publication Status */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Statistik Penerbitan Raport
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Status alur pemeriksaan dan pengesahan semester aktif
            </p>
          </div>
          <div className="space-y-3 pt-2">
            {[
              {
                label: 'Selesai / Disetujui / Final',
                count: reportStats.completed,
                color: 'bg-emerald-700',
              },
              {
                label: 'Sedang Diperiksa',
                count: reportStats.pending,
                color: 'bg-[#B8860B]',
              },
              {
                label: 'Draft / Perlu Revisi',
                count: reportStats.draft,
                color: 'bg-slate-400',
              },
            ].map((item) => {
              const pct = Math.round((item.count / totalReportPool) * 100);
              return (
                <div key={item.label} className="space-y-1">
                  <div className="flex justify-between text-xs font-medium text-slate-700">
                    <span>{item.label}</span>
                    <span className="tabular-nums">
                      {item.count} ({pct}%)
                    </span>
                  </div>
                  <div className="h-3 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full ${item.color} rounded-full`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Quick Regulatory Distinction Notice */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 text-xs text-slate-600 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <p>
          <span className="font-semibold text-slate-800">Catatan Tata Kelola:</span>{' '}
          Aplikasi ini mengelola <span className="font-medium">Rapor Peserta Didik</span> individu PKBM Muzakki (berbeda dari platform Rapor Pendidikan satuan pendidikan). Bobot nilai, KKTP, dan kenaikan kelas sepenuhnya mengikuti konfigurasi lembaga dan pengesahan Kepala PKBM.
        </p>
        <button
          type="button"
          onClick={() => setActiveMenu('curriculum')}
          className="text-[#114B32] font-semibold hover:underline shrink-0 text-left"
        >
          Atur Kurikulum & Penilaian
        </button>
      </div>
    </div>
  );
};
