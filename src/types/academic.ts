export type UserRole = 'admin' | 'kepala_pkbm' | 'guru' | 'wali_kelas';

export type ProgramCode = 'PAKET_A' | 'PAKET_B' | 'PAKET_C';

export type SubjectGroup =
  | 'struktur_kurikulum'
  | 'muatan_lokal'
  | 'pemberdayaan'
  | 'keterampilan'
  | 'kokurikuler'
  | 'ekstrakurikuler';

export type ReportCardStatus =
  | 'draft'
  | 'sedang_diperiksa'
  | 'perlu_revisi'
  | 'disetujui'
  | 'final'
  | 'diarsipkan';

export type PromotionDecisionType =
  | 'Naik Kelas'
  | 'Belum Naik Kelas'
  | 'Lulus'
  | 'Keputusan Lembaga Lainnya';

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  role: UserRole;
  teacherId?: string;
  assignedClassIds?: string[];
  active: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface InstitutionSettings {
  id: string;
  name: string;
  displayName: string;
  npsn: string;
  address: string;
  postalCode: string;
  phone: string;
  email: string;
  principalName: string;
  principalNip?: string;
  logoPath: string;
  reportPlace: string;
  reportIssueDate: string;
  principalSignatureDataUrl?: string;
  stampDataUrl?: string;
  showExtracurricularOnReport: boolean;
  showPhaseOnReport: boolean;
  showSkkOnReport: boolean;
  updatedAt?: string;
}

export interface AcademicYear {
  id: string;
  label: string; // e.g., "2026/2027"
  semester: 'Ganjil' | 'Genap';
  status: 'aktif' | 'selesai' | 'arsip';
  startDate?: string;
  endDate?: string;
}

export interface Program {
  id: string;
  code: ProgramCode;
  name: string;
  equivalentLevel: string;
  description?: string;
}

export interface SchoolClass {
  id: string;
  programId: string;
  name: string; // e.g., "Kelas 4", "Kelas 7", "Kelas 10"
  gradeLevel: number;
  phase: string; // e.g., "Fase B", "Fase C", "Fase D", "Fase E", "Fase F"
  homeroomTeacherId?: string;
  academicYearId?: string;
}

export interface AssessmentWeights {
  formative: number;
  summative: number;
  assignments: number;
  practice: number;
  project: number;
  finalAssessment: number;
}

export interface PredicateThreshold {
  label: string; // e.g., "A", "B", "C", "D"
  minScore: number;
  maxScore: number;
  descriptionPrefix: string;
}

export interface CurriculumSetting {
  id: string;
  programId: string;
  curriculumName: string;
  regulationRef: string;
  scaleMin: number;
  scaleMax: number;
  kktpThreshold: number;
  weights: AssessmentWeights;
  predicates: PredicateThreshold[];
  useNumericScore: boolean;
  usePredicate: boolean;
}

export interface Subject {
  id: string;
  programId: string;
  classId: string;
  code: string;
  name: string;
  group: SubjectGroup;
  phase: string;
  skk: number;
  teacherId?: string;
  displayOrder: number;
  learningOutcome: string;
  learningObjectives: string[];
}

export interface Teacher {
  id: string;
  nip?: string;
  nuptk?: string;
  fullName: string;
  gender: 'L' | 'P';
  birthPlace?: string;
  birthDate?: string;
  lastEducation?: string;
  phone?: string;
  email?: string;
  address?: string;
  status: 'Aktif' | 'Nonaktif';
  isHomeroom?: boolean;
}

export interface Student {
  id: string;
  nis: string;
  nisn: string;
  fullName: string;
  gender: 'L' | 'P';
  birthPlace?: string;
  birthDate?: string;
  religion?: string;
  address?: string;
  fatherName?: string;
  motherName?: string;
  parentJob?: string;
  parentPhone?: string;
  programId: string;
  classId: string;
  phase: string;
  entryYear: string;
  status: 'Aktif' | 'Lulus' | 'Pindah' | 'Keluar';
}

export interface GradeRecord {
  id: string;
  studentId: string;
  subjectId: string;
  classId: string;
  academicYearId: string;
  formative: number;
  summative: number;
  assignments: number;
  practice: number;
  project: number;
  finalAssessment: number;
  finalScore: number;
  predicate: string;
  competencyDescription: string;
  updatedBy?: string;
  updatedAt?: string;
}

export interface EmpowermentAssessment {
  id: string;
  studentId: string;
  academicYearId: string;
  activityName: string;
  aspect: string;
  scoreOrPredicate: string;
  developmentDescription: string;
  mentorTeacherId?: string;
}

export interface SkillsAssessment {
  id: string;
  studentId: string;
  academicYearId: string;
  skillName: string;
  material: string;
  practiceScore: number;
  projectScore: number;
  productNote: string;
  predicate: string;
  competencyDescription: string;
}

export interface CocurricularActivity {
  id: string;
  studentId: string;
  academicYearId: string;
  activityName: string;
  themeOrObjective: string;
  description: string;
  period: string;
  outcome: string;
}

export interface ExtracurricularAssessment {
  id: string;
  studentId: string;
  academicYearId: string;
  activityName: string;
  predicate: string;
  notes: string;
}

export interface MonthlyAttendanceItem {
  month: string;
  sickDays: number;
  excusedDays: number;
  unexcusedDays: number;
}

export interface AttendanceRecord {
  id: string;
  studentId: string;
  classId: string;
  academicYearId: string;
  sickDays: number;
  excusedDays: number;
  unexcusedDays: number;
  monthlyBreakdown?: MonthlyAttendanceItem[];
}

export interface HomeroomNote {
  id: string;
  studentId: string;
  academicYearId: string;
  developmentSummary: string;
  disciplineNote: string;
  responsibilityNote: string;
  strengths: string;
  improvementsNeeded: string;
  nextSemesterAdvice: string;
  authorTeacherId?: string;
}

export interface PromotionDecision {
  id: string;
  studentId: string;
  academicYearId: string;
  recommendation: string;
  decision: PromotionDecisionType;
  targetClassLabel: string;
  approvedByPrincipal: boolean;
  approvedAt?: string;
}

export interface ReportCardSnapshot {
  generatedAt: string;
  institution: InstitutionSettings;
  academicYear: AcademicYear;
  program: Program;
  schoolClass: SchoolClass;
  student: Student;
  homeroomTeacherName: string;
  grades: Array<{
    subjectCode: string;
    subjectName: string;
    group: SubjectGroup;
    skk: number;
    finalScore: number;
    predicate: string;
    competencyDescription: string;
  }>;
  empowerments: EmpowermentAssessment[];
  skills: SkillsAssessment[];
  cocurriculars: CocurricularActivity[];
  extracurriculars: ExtracurricularAssessment[];
  attendance: AttendanceRecord;
  homeroomNote?: HomeroomNote;
  promotionDecision?: PromotionDecision;
  useNumericScore: boolean;
  usePredicate: boolean;
}

export interface ReportCard {
  id: string;
  studentId: string;
  classId: string;
  programId: string;
  academicYearId: string;
  status: ReportCardStatus;
  locked: boolean;
  revisionNote?: string;
  snapshot?: ReportCardSnapshot;
  driveFileId?: string;
  driveWebViewLink?: string;
  publishedAt?: string;
  updatedAt?: string;
}

export interface AuditLog {
  id: string;
  actorUid: string;
  actorName: string;
  action: string;
  entityType: string;
  entityId: string;
  detail: string;
  createdAt: string;
}

export interface AcademicDataset {
  institution: InstitutionSettings;
  academicYears: AcademicYear[];
  programs: Program[];
  classes: SchoolClass[];
  curriculumSettings: CurriculumSetting[];
  subjects: Subject[];
  teachers: Teacher[];
  students: Student[];
  grades: GradeRecord[];
  empowerments: EmpowermentAssessment[];
  skills: SkillsAssessment[];
  cocurriculars: CocurricularActivity[];
  extracurriculars: ExtracurricularAssessment[];
  attendance: AttendanceRecord[];
  homeroomNotes: HomeroomNote[];
  promotionDecisions: PromotionDecision[];
  reportCards: ReportCard[];
  users: UserProfile[];
  auditLogs: AuditLog[];
  empowermentAspects: string[];
}
