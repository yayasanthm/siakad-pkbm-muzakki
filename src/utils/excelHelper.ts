import * as XLSX from 'xlsx';
import type { Program, SchoolClass, Student, Subject } from '../types/academic';

export function exportStudentsToExcel(
  students: Student[],
  programs: Program[],
  classes: SchoolClass[],
  filename = 'Daftar_Peserta_Didik_PKBM_Muzakki.xlsx'
): void {
  const rows = students.map((s, idx) => {
    const prog = programs.find((p) => p.id === s.programId)?.name ?? s.programId;
    const cls = classes.find((c) => c.id === s.classId)?.name ?? s.classId;
    return {
      No: idx + 1,
      NIS: s.nis,
      NISN: s.nisn,
      'Nama Lengkap': s.fullName,
      'L/P': s.gender,
      'Tempat Lahir': s.birthPlace ?? '',
      'Tanggal Lahir': s.birthDate ?? '',
      Agama: s.religion ?? '',
      Alamat: s.address ?? '',
      'Nama Ayah': s.fatherName ?? '',
      'Nama Ibu': s.motherName ?? '',
      'Pekerjaan Orang Tua': s.parentJob ?? '',
      'HP Orang Tua': s.parentPhone ?? '',
      Program: prog,
      Kelas: cls,
      Fase: s.phase,
      'Tahun Masuk': s.entryYear,
      Status: s.status,
    };
  });

  const ws = XLSX.utils.json_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Peserta Didik');
  XLSX.writeFile(wb, filename);
}

export function downloadStudentTemplateExcel(): void {
  const sample = [
    {
      NIS: '20260799',
      NISN: '0123456799',
      'Nama Lengkap': 'Contoh Peserta Didik',
      'L/P': 'L',
      'Tempat Lahir': 'Kotabaru',
      'Tanggal Lahir': '2012-04-15',
      Agama: 'Islam',
      Alamat: 'Jl. Jendral Sudirman RT.07, Kotabaru Hilir',
      'Nama Ayah': 'Ahmad',
      'Nama Ibu': 'Siti',
      'Pekerjaan Orang Tua': 'Wiraswasta',
      'HP Orang Tua': '0812-3456-7890',
      Program: 'Paket B',
      Kelas: 'Kelas 7',
      Fase: 'Fase D',
      'Tahun Masuk': '2026',
      Status: 'Aktif',
    },
  ];
  const ws = XLSX.utils.json_to_sheet(sample);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Template Siswa');
  XLSX.writeFile(wb, 'Template_Import_Peserta_Didik_PKBM_Muzakki.xlsx');
}

export function downloadGradeTemplateExcel(
  students: Student[],
  subject: Subject | undefined
): void {
  const rows = students.map((s) => ({
    NIS: s.nis,
    NISN: s.nisn,
    'Nama Lengkap': s.fullName,
    'Kode Mapel': subject?.code ?? 'MAPEL',
    Formatif: 80,
    Sumatif: 82,
    Tugas: 85,
    Praktik: 80,
    Proyek: 84,
    'Asesmen Akhir': 82,
    'Deskripsi Capaian':
      'Peserta didik menunjukkan penguasaan kompetensi dasar dengan baik.',
  }));
  const ws = XLSX.utils.json_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Template Nilai');
  XLSX.writeFile(
    wb,
    `Template_Nilai_${subject?.code ?? 'Mapel'}_PKBM_Muzakki.xlsx`
  );
}

export async function parseStudentsFile(
  file: File,
  programs: Program[],
  classes: SchoolClass[]
): Promise<Omit<Student, 'id'>[]> {
  const buf = await file.arrayBuffer();
  const wb = XLSX.read(buf, { type: 'array' });
  const sheet = wb.Sheets[wb.SheetNames[0]];
  const raw = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet);

  return raw
    .filter((row) => row['Nama Lengkap'] && (row['NIS'] || row['NISN']))
    .map((row) => {
      const progText = String(row['Program'] ?? 'Paket B').toLowerCase();
      const prog =
        programs.find((p) => p.name.toLowerCase() === progText) ??
        programs.find((p) => progText.includes(p.name.toLowerCase())) ??
        programs[1];

      const clsText = String(row['Kelas'] ?? '').toLowerCase();
      const cls =
        classes.find(
          (c) => c.programId === prog.id && c.name.toLowerCase() === clsText
        ) ?? classes.find((c) => c.programId === prog.id) ?? classes[0];

      const genderRaw = String(row['L/P'] ?? 'L').trim().toUpperCase();
      const gender: 'L' | 'P' = genderRaw.startsWith('P') ? 'P' : 'L';
      const statusRaw = String(row['Status'] ?? 'Aktif').trim();
      const status: Student['status'] =
        statusRaw === 'Lulus' || statusRaw === 'Pindah' || statusRaw === 'Keluar'
          ? statusRaw
          : 'Aktif';

      return {
        nis: String(row['NIS'] ?? '').trim(),
        nisn: String(row['NISN'] ?? '').trim(),
        fullName: String(row['Nama Lengkap'] ?? '').trim(),
        gender,
        birthPlace: String(row['Tempat Lahir'] ?? '').trim(),
        birthDate: String(row['Tanggal Lahir'] ?? '').trim(),
        religion: String(row['Agama'] ?? 'Islam').trim(),
        address: String(row['Alamat'] ?? '').trim(),
        fatherName: String(row['Nama Ayah'] ?? '').trim(),
        motherName: String(row['Nama Ibu'] ?? '').trim(),
        parentJob: String(row['Pekerjaan Orang Tua'] ?? '').trim(),
        parentPhone: String(row['HP Orang Tua'] ?? '').trim(),
        programId: prog.id,
        classId: cls.id,
        phase: String(row['Fase'] ?? cls.phase).trim(),
        entryYear: String(row['Tahun Masuk'] ?? '2026').trim(),
        status,
      };
    });
}

export async function parseGradesFile(file: File): Promise<
  Array<{
    nis: string;
    formative: number;
    summative: number;
    assignments: number;
    practice: number;
    project: number;
    finalAssessment: number;
    competencyDescription: string;
  }>
> {
  const buf = await file.arrayBuffer();
  const wb = XLSX.read(buf, { type: 'array' });
  const sheet = wb.Sheets[wb.SheetNames[0]];
  const raw = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet);

  return raw
    .filter((row) => row['NIS'])
    .map((row) => ({
      nis: String(row['NIS']).trim(),
      formative: Number(row['Formatif'] ?? 0) || 0,
      summative: Number(row['Sumatif'] ?? 0) || 0,
      assignments: Number(row['Tugas'] ?? 0) || 0,
      practice: Number(row['Praktik'] ?? 0) || 0,
      project: Number(row['Proyek'] ?? 0) || 0,
      finalAssessment: Number(row['Asesmen Akhir'] ?? 0) || 0,
      competencyDescription: String(row['Deskripsi Capaian'] ?? '').trim(),
    }));
}
