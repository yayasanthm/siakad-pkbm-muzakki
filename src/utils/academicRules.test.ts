import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildDriveFolderPath,
  canTransitionReportStatus,
  computeWeightedScore,
  formatReportPdfFilename,
  resolvePredicate,
  validateUniqueStudentIds,
} from './academicRules';
import type { PredicateThreshold, Student } from '../types/academic';

test('computeWeightedScore calculates accurate weighted average', () => {
  const score = computeWeightedScore(
    {
      formative: 80,
      summative: 90,
      assignments: 85,
      practice: 88,
      project: 92,
      finalAssessment: 84,
    },
    {
      formative: 20,
      summative: 25,
      assignments: 15,
      practice: 15,
      project: 15,
      finalAssessment: 10,
    }
  );
  assert.equal(score, 86.7);
});

test('resolvePredicate maps score into configured thresholds', () => {
  const predicates: PredicateThreshold[] = [
    { label: 'A', minScore: 90, maxScore: 100, descriptionPrefix: 'Sangat Baik' },
    { label: 'B', minScore: 80, maxScore: 89.9, descriptionPrefix: 'Baik' },
    { label: 'C', minScore: 70, maxScore: 79.9, descriptionPrefix: 'Cukup' },
    { label: 'D', minScore: 0, maxScore: 69.9, descriptionPrefix: 'Perlu Bimbingan' },
  ];
  assert.equal(resolvePredicate(92, predicates), 'A');
  assert.equal(resolvePredicate(85, predicates), 'B');
  assert.equal(resolvePredicate(74, predicates), 'C');
  assert.equal(resolvePredicate(62, predicates), 'D');
});

test('validateUniqueStudentIds prevents duplicate NIS and NISN', () => {
  const existing: Student[] = [
    {
      id: 'stu-1',
      nis: '2026001',
      nisn: '0123456789',
      fullName: 'Ahmad Fauzan',
      gender: 'L',
      programId: 'prog-b',
      classId: 'cls-8',
      phase: 'Fase D',
      entryYear: '2025',
      status: 'Aktif',
    },
  ];

  const dupNis = validateUniqueStudentIds(existing, {
    nis: '2026001',
    nisn: '9999999999',
  });
  assert.equal(dupNis.valid, false);

  const dupNisn = validateUniqueStudentIds(existing, {
    nis: '2026999',
    nisn: '0123456789',
  });
  assert.equal(dupNisn.valid, false);

  const sameIdEdit = validateUniqueStudentIds(existing, {
    id: 'stu-1',
    nis: '2026001',
    nisn: '0123456789',
  });
  assert.equal(sameIdEdit.valid, true);
});

test('formatReportPdfFilename follows strict Indonesian report naming convention', () => {
  const filename = formatReportPdfFilename({
    studentName: 'Siti Aminah',
    programName: 'Paket B',
    className: 'Kelas 8',
    semester: 'Ganjil',
    academicYearLabel: '2026/2027',
  });
  assert.equal(filename, 'RAPOR_SITI_AMINAH_PAKET_B_KELAS_8_GANJIL_2026-2027.pdf');
});

test('buildDriveFolderPath builds structured Google Drive archive path', () => {
  const folders = buildDriveFolderPath({
    academicYearLabel: '2026/2027',
    semester: 'Ganjil',
    programName: 'Paket A',
    className: 'Kelas 4',
  });
  assert.deepEqual(folders, [
    'ARSIP RAPORT PKBM MUZAKKI',
    '2026-2027',
    'SEMESTER GANJIL',
    'PAKET A',
    'KELAS 4',
  ]);
});

test('canTransitionReportStatus enforces final locking and principal approval', () => {
  const guruFinalize = canTransitionReportStatus('sedang_diperiksa', 'final', 'guru');
  assert.equal(guruFinalize.allowed, false);

  const principalFinalize = canTransitionReportStatus('disetujui', 'final', 'kepala_pkbm');
  assert.equal(principalFinalize.allowed, true);

  const guruEditFinal = canTransitionReportStatus('final', 'draft', 'guru');
  assert.equal(guruEditFinal.allowed, false);

  const adminReopen = canTransitionReportStatus('final', 'perlu_revisi', 'admin');
  assert.equal(adminReopen.allowed, true);
});
