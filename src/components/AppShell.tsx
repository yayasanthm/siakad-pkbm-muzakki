import React, { useState } from 'react';
import {
  Archive,
  Award,
  BookOpen,
  BookOpenCheck,
  Building2,
  Calendar,
  CalendarCheck2,
  CheckCircle2,
  ClipboardEdit,
  Cloud,
  Compass,
  FileText,
  Info,
  Layers,
  LayoutDashboard,
  LogOut,
  Menu,
  Printer,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Target,
  TrendingUp,
  UserCheck,
  Users,
  Wrench,
  X,
  AlertCircle,
} from 'lucide-react';
import { useAcademic, type MenuId } from '../context/AcademicContext';
import type { UserRole } from '../types/academic';
import { DashboardView } from './DashboardView';
import { StudentsView } from './StudentsView';
import { TeachersView } from './TeachersView';
import { AcademicYearsView, ClassesView } from './ClassesAndYearsView';
import { CurriculumView, SubjectsView } from './CurriculumAndSubjectsView';
import { GradesView } from './GradesView';
import { EmpowermentView, SkillsView } from './EmpowermentAndSkillsView';
import {
  AttendanceView,
  CocurricularView,
  ExtracurricularView,
  HomeroomNotesView,
} from './AttendanceAndActivitiesView';
import { PromotionView } from './PromotionView';
import { ReportCardView } from './ReportCardView';
import { GoogleIntegrationView } from './GoogleIntegrationView';
import {
  AppSettingsView,
  InstitutionSettingsView,
  UserManagementView,
} from './SettingsViews';

interface NavItem {
  id: MenuId;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

interface NavGroup {
  title: string;
  items: NavItem[];
}

const NAV_GROUPS: NavGroup[] = [
  {
    title: 'Utama',
    items: [{ id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard }],
  },
  {
    title: 'Master Data',
    items: [
      { id: 'students', label: 'Data Peserta Didik', icon: Users },
      { id: 'teachers', label: 'Data Guru', icon: UserCheck },
      { id: 'classes', label: 'Data Paket dan Kelas', icon: Layers },
      { id: 'academic_years', label: 'Tahun Pelajaran', icon: Calendar },
    ],
  },
  {
    title: 'Kurikulum & Mapel',
    items: [
      { id: 'curriculum', label: 'Kurikulum', icon: BookOpenCheck },
      { id: 'subjects', label: 'Mata Pelajaran', icon: BookOpen },
      { id: 'learning_outcomes', label: 'Capaian Pembelajaran', icon: Target },
    ],
  },
  {
    title: 'Penilaian & Perkembangan',
    items: [
      { id: 'grades', label: 'Input Nilai', icon: ClipboardEdit },
      { id: 'empowerment', label: 'Penilaian Pemberdayaan', icon: Sparkles },
      { id: 'skills', label: 'Penilaian Keterampilan', icon: Wrench },
      { id: 'attendance', label: 'Absensi', icon: CalendarCheck2 },
      { id: 'cocurricular', label: 'Kegiatan Kokurikuler', icon: Compass },
      { id: 'extracurricular', label: 'Ekstrakurikuler', icon: Award },
      { id: 'homeroom_notes', label: 'Catatan Wali Kelas', icon: FileText },
      { id: 'promotion', label: 'Kenaikan Kelas', icon: TrendingUp },
    ],
  },
  {
    title: 'Raport & Arsip',
    items: [
      { id: 'print_report', label: 'Cetak Raport', icon: Printer },
      { id: 'report_archive', label: 'Arsip Raport', icon: Archive },
    ],
  },
  {
    title: 'Pengaturan',
    items: [
      { id: 'institution_settings', label: 'Pengaturan Lembaga', icon: Building2 },
      { id: 'user_management', label: 'Manajemen Pengguna', icon: ShieldCheck },
      { id: 'google_integration', label: 'Integrasi Google', icon: Cloud },
      { id: 'app_settings', label: 'Pengaturan Aplikasi', icon: SlidersHorizontal },
    ],
  },
];

const MENU_TITLES: Record<MenuId, { title: string; group: string }> = {
  dashboard: { title: 'Dashboard Akademik', group: 'Utama' },
  students: { title: 'Data Peserta Didik', group: 'Master Data' },
  teachers: { title: 'Data Guru / Tutor', group: 'Master Data' },
  classes: { title: 'Data Paket dan Kelas', group: 'Master Data' },
  academic_years: { title: 'Tahun Pelajaran & Semester', group: 'Master Data' },
  curriculum: { title: 'Kurikulum & Pengaturan Penilaian', group: 'Kurikulum & Mapel' },
  subjects: { title: 'Mata Pelajaran', group: 'Kurikulum & Mapel' },
  learning_outcomes: { title: 'Capaian Pembelajaran & Tujuan Pembelajaran', group: 'Kurikulum & Mapel' },
  grades: { title: 'Input Nilai Mata Pelajaran', group: 'Penilaian & Perkembangan' },
  empowerment: { title: 'Penilaian Pemberdayaan', group: 'Penilaian & Perkembangan' },
  skills: { title: 'Penilaian Keterampilan', group: 'Penilaian & Perkembangan' },
  attendance: { title: 'Absensi Peserta Didik', group: 'Penilaian & Perkembangan' },
  cocurricular: { title: 'Kegiatan Kokurikuler', group: 'Penilaian & Perkembangan' },
  extracurricular: { title: 'Ekstrakurikuler', group: 'Penilaian & Perkembangan' },
  homeroom_notes: { title: 'Catatan Wali Kelas', group: 'Penilaian & Perkembangan' },
  promotion: { title: 'Kenaikan Kelas & Kelulusan', group: 'Penilaian & Perkembangan' },
  print_report: { title: 'Pratinjau & Cetak Raport A4', group: 'Raport & Arsip' },
  report_archive: { title: 'Arsip Raport & Riwayat Kunci', group: 'Raport & Arsip' },
  institution_settings: { title: 'Pengaturan Identitas Lembaga', group: 'Pengaturan' },
  user_management: { title: 'Manajemen Pengguna & Hak Akses', group: 'Pengaturan' },
  google_integration: { title: 'Integrasi Google Drive & Sheets', group: 'Pengaturan' },
  app_settings: { title: 'Pengaturan Aplikasi & Cadangan', group: 'Pengaturan' },
};

const ROLE_NAMES: Record<UserRole, string> = {
  admin: 'Admin',
  kepala_pkbm: 'Kepala PKBM',
  wali_kelas: 'Wali Kelas',
  guru: 'Guru Mapel',
};

export const AppShell: React.FC = () => {
  const {
    dataset,
    activeMenu,
    setActiveMenu,
    selectedAcademicYearId,
    setSelectedAcademicYearId,
    authMode,
    currentUser,
    switchPreviewRole,
    logout,
    toasts,
    dismissToast,
  } = useAcademic();

  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);

  const { institution } = dataset;
  const activeMeta = MENU_TITLES[activeMenu] ?? MENU_TITLES.dashboard;

  const handleSelectMenu = (menu: MenuId) => {
    setActiveMenu(menu);
    setMobileDrawerOpen(false);
  };

  const renderActiveView = () => {
    switch (activeMenu) {
      case 'dashboard':
        return <DashboardView />;
      case 'students':
        return <StudentsView />;
      case 'teachers':
        return <TeachersView />;
      case 'classes':
        return <ClassesView />;
      case 'academic_years':
        return <AcademicYearsView />;
      case 'curriculum':
        return <CurriculumView />;
      case 'subjects':
        return <SubjectsView mode="subjects" />;
      case 'learning_outcomes':
        return <SubjectsView mode="outcomes" />;
      case 'grades':
        return <GradesView />;
      case 'empowerment':
        return <EmpowermentView />;
      case 'skills':
        return <SkillsView />;
      case 'attendance':
        return <AttendanceView />;
      case 'cocurricular':
        return <CocurricularView />;
      case 'extracurricular':
        return <ExtracurricularView />;
      case 'homeroom_notes':
        return <HomeroomNotesView />;
      case 'promotion':
        return <PromotionView />;
      case 'print_report':
        return <ReportCardView mode="print" />;
      case 'report_archive':
        return <ReportCardView mode="archive" />;
      case 'institution_settings':
        return <InstitutionSettingsView />;
      case 'user_management':
        return <UserManagementView />;
      case 'google_integration':
        return <GoogleIntegrationView />;
      case 'app_settings':
        return <AppSettingsView />;
      default:
        return <DashboardView />;
    }
  };

  const sidebarContent = (
    <div className="flex flex-col h-full bg-[#114B32] text-white">
      {/* Institutional Brand Header */}
      <div className="px-4 py-4 border-b border-white/15 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-11 h-11 bg-white rounded-lg p-1 flex items-center justify-center shrink-0">
            <img
              src={institution.logoPath}
              alt={`Logo ${institution.displayName}`}
              referrerPolicy="no-referrer"
              className="w-full h-full object-contain"
            />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-bold tracking-wide text-white leading-tight">
              {institution.displayName}
            </p>
            <p className="text-[11px] text-[#F4D37E] truncate mt-0.5">
              SIAKAD & Raport Digital
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setMobileDrawerOpen(false)}
          aria-label="Tutup menu navigasi"
          className="lg:hidden p-1.5 rounded-lg text-emerald-100 hover:bg-white/10"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Navigation Groups */}
      <nav aria-label="Menu Utama SIAKAD" className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
        {NAV_GROUPS.map((group) => (
          <div key={group.title} className="space-y-1">
            <p className="px-3 text-[11px] font-semibold uppercase tracking-wider text-emerald-200/70">
              {group.title}
            </p>
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const Icon = item.icon;
                const isActive = activeMenu === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelectMenu(item.id)}
                    aria-current={isActive ? 'page' : undefined}
                    className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-left text-sm transition-colors ${
                      isActive
                        ? 'bg-white/15 text-white font-semibold'
                        : 'text-emerald-100/90 hover:bg-white/10 hover:text-white font-normal'
                    }`}
                  >
                    <Icon
                      className={`w-4 h-4 shrink-0 ${
                        isActive ? 'text-[#F4D37E]' : 'text-emerald-200/80'
                      }`}
                    />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Sidebar Footer Info */}
      <div className="px-4 py-3 border-t border-white/15 text-[11px] text-emerald-100/80 space-y-0.5">
        <p className="font-medium text-white truncate">Kepala: {institution.principalName}</p>
        <p className="truncate">
          {institution.npsn ? `NPSN ${institution.npsn}` : 'NPSN belum diisi'} · {institution.phone}
        </p>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-slate-50 text-slate-900">
      {/* Desktop Left Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen no-print">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer Overlay */}
      {mobileDrawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex no-print">
          <div
            className="fixed inset-0 bg-slate-900/50"
            onClick={() => setMobileDrawerOpen(false)}
          />
          <aside className="relative w-72 max-w-[85vw] h-full z-10 shadow-xl">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Application Header */}
        <header className="sticky top-0 z-30 bg-white border-b border-slate-200 px-4 sm:px-6 py-3 no-print">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileDrawerOpen(true)}
                aria-label="Buka menu navigasi"
                className="lg:hidden p-2 -ml-1 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50"
              >
                <Menu className="w-5 h-5" />
              </button>

              <div className="lg:hidden w-8 h-8 bg-white border border-slate-200 rounded-md p-0.5 flex items-center justify-center shrink-0">
                <img
                  src={institution.logoPath}
                  alt={institution.displayName}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-contain"
                />
              </div>

              <div className="min-w-0">
                <p className="text-[11px] font-medium text-slate-500 truncate">
                  {institution.displayName} · {activeMeta.group}
                </p>
                <h2 className="text-base sm:text-lg font-bold text-slate-900 truncate">
                  {activeMeta.title}
                </h2>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 sm:gap-3">
              {/* Academic Year & Semester Selector */}
              <div className="flex items-center gap-1.5">
                <label htmlFor="header-academic-year" className="sr-only">
                  Tahun Pelajaran dan Semester
                </label>
                <select
                  id="header-academic-year"
                  value={selectedAcademicYearId}
                  onChange={(e) => setSelectedAcademicYearId(e.target.value)}
                  className="px-2.5 py-1.5 text-xs sm:text-sm font-medium bg-slate-50 border border-slate-200 rounded-lg text-slate-800"
                >
                  {dataset.academicYears.map((ay) => (
                    <option key={ay.id} value={ay.id}>
                      {ay.label} · Semester {ay.semester}
                    </option>
                  ))}
                </select>
              </div>

              {/* Preview Role Switcher for Testing RBAC */}
              {authMode === 'preview' && currentUser && (
                <div className="flex items-center gap-1.5">
                  <label htmlFor="header-role-switcher" className="sr-only">
                    Simulasi Peran Pengguna
                  </label>
                  <select
                    id="header-role-switcher"
                    value={currentUser.role}
                    onChange={(e) => switchPreviewRole(e.target.value as UserRole)}
                    className="px-2.5 py-1.5 text-xs font-medium bg-amber-50 border border-amber-200 rounded-lg text-amber-900"
                  >
                    <option value="admin">Peran: Admin</option>
                    <option value="kepala_pkbm">Peran: Kepala PKBM</option>
                    <option value="wali_kelas">Peran: Wali Kelas</option>
                    <option value="guru">Peran: Guru Mapel</option>
                  </select>
                </div>
              )}

              {/* User Identity & Logout */}
              {currentUser && (
                <div className="hidden md:flex flex-col items-end text-right pl-2 border-l border-slate-200">
                  <span className="text-xs font-semibold text-slate-900 truncate max-w-[180px]">
                    {currentUser.displayName}
                  </span>
                  <span className="text-[11px] text-slate-500">
                    {ROLE_NAMES[currentUser.role]}
                    {authMode === 'preview' ? ' · Pratinjau Lokal' : ' · Terhubung Cloud'}
                  </span>
                </div>
              )}

              <button
                type="button"
                onClick={() => void logout()}
                aria-label="Keluar dari sistem"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs sm:text-sm font-medium text-slate-700 border border-slate-200 rounded-lg hover:bg-slate-50"
              >
                <LogOut className="w-4 h-4 text-slate-500" />
                <span className="hidden sm:inline">Keluar</span>
              </button>
            </div>
          </div>
        </header>

        {/* Active Workspace View */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          {renderActiveView()}
        </main>
      </div>

      {/* Toast Notification Stack */}
      {toasts.length > 0 && (
        <div
          aria-live="polite"
          className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm w-full px-4 sm:px-0 no-print"
        >
          {toasts.map((toast) => (
            <div
              key={toast.id}
              className={`flex items-start gap-2.5 p-3.5 rounded-xl border shadow-md bg-white text-sm ${
                toast.type === 'error'
                  ? 'border-red-200 text-red-900'
                  : toast.type === 'success'
                  ? 'border-emerald-200 text-emerald-950'
                  : 'border-slate-200 text-slate-800'
              }`}
            >
              {toast.type === 'error' ? (
                <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
              ) : toast.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 text-[#114B32] shrink-0 mt-0.5" />
              ) : (
                <Info className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
              )}
              <p className="flex-1 min-w-0 leading-snug [overflow-wrap:anywhere]">{toast.message}</p>
              <button
                type="button"
                onClick={() => dismissToast(toast.id)}
                aria-label="Tutup notifikasi"
                className="text-slate-400 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
