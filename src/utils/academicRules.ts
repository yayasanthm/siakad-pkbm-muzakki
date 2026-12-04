import type {
  AcademicDataset,
  AcademicYear,
  AssessmentWeights,
  CurriculumSetting,
  GradeRecord,
  PredicateThreshold,
  ReportCard,
  ReportCardSnapshot,
  ReportCardStatus,
  Student,
  Subject,
} from '../types/academic';

export function computeWeightedScore(
  scores: {
    formative: number;
    summative: number;
    assignments: number;
    practice: number;
    project: number;
    finalAssessment: number;
  },
  weights: AssessmentWeights
): number {
  const totalWeight =
    weights.formative +
    weights.summative +
    weights.assignments +
    weights.practice +
    weights.project +
    weights.finalAssessment;

  if (totalWeight <= 0) {
    return 0;
  }

  const weightedSum =
    scores.formative * weights.formative +
    scores.summative * weights.summative +
    scores.assignments * weights.assignments +
    scores.practice * weights.practice +
    scores.project * weights.project +
    scores.finalAssessment * weights.finalAssessment;

  const raw = weightedSum / totalWeight;
  return Math.round(Math.max(0, Math.min(100, raw)) * 10) / 10;
}

export function resolvePredicate(
  score: number,
  predicates: PredicateThreshold[]
): string {
  const sorted = [...predicates].sort((a, b) => b.minScore - a.minScore);
  for (const item of sorted) {
    if (score >= item.minScore && score <= item.maxScore) {
      return item.label;
    }
  }
  return sorted.length > 0 ? sorted[sorted.length - 1].label : '-';
}

export function validateUniqueStudentIds(
  students: Student[],
  candidate: { id?: string; nis: string; nisn: string }
): { valid: boolean; error?: string } {
  const normalizedNis = candidate.nis.trim();
  const normalizedNisn = candidate.nisn.trim();

  if (!normalizedNis || !normalizedNisn) {
    return { valid: false, error: 'NIS dan NISN wajib diisi.' };
  }

  const dupNis = students.find(
    (s) => s.nis.trim() === normalizedNis && s.id !== candidate.id
  );
  if (dupNis) {
    return {
      valid: false,
      error: `NIS ${normalizedNis} sudah terdaftar atas nama ${dupNis.fullName}.`,
    };
  }

  const dupNisn = students.find(
    (s) => s.nisn.trim() === normalizedNisn && s.id !== candidate.id
  );
  if (dupNisn) {
    return {
      valid: false,
      error: `NISN ${normalizedNisn} sudah terdaftar atas nama ${dupNisn.fullName}.`,
    };
  }

  return { valid: true };
}

export function sanitizeFileSegment(value: string): string {
  return value
    .trim()
    .replace(/\s+/g, ' ')
    .replace(/[\\/:*?"<>|]/g, '-')
    .toUpperCase();
}

export function formatReportPdfFilename(params: {
  studentName: string;
  programName: string;
  className: string;
  semester: string;
  academicYearLabel: string;
}): string {
  const name = sanitizeFileSegment(params.studentName).replace(/\s+/g, '_');
  const pkt = sanitizeFileSegment(params.programName).replace(/\s+/g, '_');
  const cls = sanitizeFileSegment(params.className).replace(/\s+/g, '_');
  const sem = sanitizeFileSegment(params.semester).replace(/\s+/g, '_');
  const yr = sanitizeFileSegment(params.academicYearLabel).replace(/\//g, '-');
  return `RAPOR_${name}_${pkt}_${cls}_${sem}_${yr}.pdf`;
}

export function buildDriveFolderPath(params: {
  academicYearLabel: string;
  semester: 'Ganjil' | 'Genap';
  programName: string;
  className: string;
}): string[] {
  const yrFolder = params.academicYearLabel.replace(/\//g, '-');
  const semFolder = `SEMESTER ${params.semester.toUpperCase()}`;
  const pktFolder = params.programName.toUpperCase();
  const clsFolder = params.className.toUpperCase();
  return ['ARSIP RAPORT PKBM MUZAKKI', yrFolder, semFolder, pktFolder, clsFolder];
}

export function canTransitionReportStatus(
  from: ReportCardStatus,
  to: ReportCardStatus,
  actorRole: 'admin' | 'kepala_pkbm' | 'guru' | 'wali_kelas'
): { allowed: boolean; reason?: string } {
  if (from === 'final' || from === 'diarsipkan') {
    if (to === 'perlu_revisi' && (actorRole === 'admin' || actorRole === 'kepala_pkbm')) {
      return { allowed: true };
    }
    if (from === 'final' && to === 'diarsipkan' && actorRole === 'admin') {
      return { allowed: true };
    }
    return {
      allowed: false,
      reason: 'Raport final terkunci. Hanya Admin atau Kepala PKBM yang dapat membuka kembali untuk revisi.',
    };
  }

  if (to === 'disetujui' || to === 'final') {
    if (actorRole !== 'admin' && actorRole !== 'kepala_pkbm') {
      return {
        allowed: false,
        reason: 'Persetujuan dan finalisasi raport hanya dapat dilakukan oleh Kepala PKBM atau Admin.',
      };
    }
  }

  return { allowed: true };
}

export function buildReportCardSnapshot(
  dataset: AcademicDataset,
  studentId: string,
  academicYearId: string
): ReportCardSnapshot | null {
  const student = dataset.students.find((s) => s.id === studentId);
  const academicYear = dataset.academicYears.find((y) => y.id === academicYearId);
  if (!student || !academicYear) return null;

  const program = dataset.programs.find((p) => p.id === student.programId);
  const schoolClass = dataset.classes.find((c) => c.id === student.classId);
  if (!program || !schoolClass) return null;

  const curriculum: CurriculumSetting | undefined = dataset.curriculumSettings.find(
    (c) => c.programId === program.id
  );

  const homeroomTeacher = dataset.teachers.find(
    (t) => t.id === schoolClass.homeroomTeacherId
  );

  const classSubjects: Subject[] = dataset.subjects
    .filter(
      (sub) =>
        sub.programId === program.id &&
        sub.classId === schoolClass.id &&
        (sub.group === 'struktur_kurikulum' || sub.group === 'muatan_lokal')
    )
    .sort((a, b) => a.displayOrder - b.displayOrder);

  const grades = classSubjects.map((sub) => {
    const g: GradeRecord | undefined = dataset.grades.find(
      (gr) =>
        gr.studentId === student.id &&
        gr.subjectId === sub.id &&
        gr.academicYearId === academicYear.id
    );
    return {
      subjectCode: sub.code,
      subjectName: sub.name,
      group: sub.group,
      skk: sub.skk,
      finalScore: g ? g.finalScore : 0,
      predicate: g ? g.predicate : '-',
      competencyDescription:
        g && g.competencyDescription.trim()
          ? g.competencyDescription
          : 'Penilaian dan deskripsi capaian belum diinput oleh guru pengampu.',
    };
  });

  const empowerments = dataset.empowerments.filter(
    (e) => e.studentId === student.id && e.academicYearId === academicYear.id
  );

  const skills = dataset.skills.filter(
    (sk) => sk.studentId === student.id && sk.academicYearId === academicYear.id
  );

  const cocurriculars = dataset.cocurriculars.filter(
    (c) => c.studentId === student.id && c.academicYearId === academicYear.id
  );

  const extracurriculars = dataset.extracurriculars.filter(
    (ex) => ex.studentId === student.id && ex.academicYearId === academicYear.id
  );

  const attendance = dataset.attendance.find(
    (a) => a.studentId === student.id && a.academicYearId === academicYear.id
  ) ?? {
    id: `att_${student.id}_${academicYear.id}`,
    studentId: student.id,
    classId: schoolClass.id,
    academicYearId: academicYear.id,
    sickDays: 0,
    excusedDays: 0,
    unexcusedDays: 0,
  };

  const homeroomNote = dataset.homeroomNotes.find(
    (n) => n.studentId === student.id && n.academicYearId === academicYear.id
  );

  const promotionDecision =
    academicYear.semester === 'Genap'
      ? dataset.promotionDecisions.find(
          (p) => p.studentId === student.id && p.academicYearId === academicYear.id
        )
      : undefined;

  return {
    generatedAt: new Date().toISOString(),
    institution: dataset.institution,
    academicYear,
    program,
    schoolClass,
    student,
    homeroomTeacherName: homeroomTeacher?.fullName || 'Belum ditetapkan',
    grades,
    empowerments,
    skills,
    cocurriculars,
    extracurriculars,
    attendance,
    homeroomNote,
    promotionDecision,
    useNumericScore: curriculum ? curriculum.useNumericScore : true,
    usePredicate: curriculum ? curriculum.usePredicate : true,
  };
}

export function getActiveAcademicYear(years: AcademicYear[]): AcademicYear {
  return years.find((y) => y.status === 'aktif') ?? years[0];
}

export function countReportStatuses(
  students: Student[],
  reportCards: ReportCard[],
  academicYearId: string
): { completed: number; pending: number; draft: number } {
  let completed = 0;
  let pending = 0;
  let draft = 0;

  for (const s of students) {
    const rc = reportCards.find(
      (r) => r.studentId === s.id && r.academicYearId === academicYearId
    );
    if (!rc || rc.status === 'draft' || rc.status === 'perlu_revisi') {
      draft++;
    } else if (rc.status === 'final' || rc.status === 'diarsipkan' || rc.status === 'disetujui') {
      completed++;
    } else {
      pending++;
    }
  }

  return { completed, pending, draft };
}
