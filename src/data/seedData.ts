import type {
  AcademicDataset,
  AcademicYear,
  CurriculumSetting,
  InstitutionSettings,
  Program,
  SchoolClass,
  Student,
  Subject,
  Teacher,
} from '../types/academic';

export const DEFAULT_INSTITUTION: InstitutionSettings = {
  id: 'main',
  name: 'PKBM MUZAKKI',
  displayName: 'PKBM MUZAKKI KOTABARU',
  npsn: '',
  address:
    'Jl. Jendral Sudirman RT.07, Kelurahan Kotabaru Hilir, Kecamatan Pulau Laut Utara, Kabupaten Kotabaru, Provinsi Kalimantan Selatan.',
  postalCode: '',
  phone: '0878-8888-8489',
  email: '',
  principalName: 'Kholidah, S.Pd.',
  principalNip: '',
  logoPath: '/assets/aistudio/logo_pkbm_32f2ac04.jpg',
  reportPlace: 'Kotabaru',
  reportIssueDate: '2026-12-19',
  showExtracurricularOnReport: true,
  showPhaseOnReport: true,
  showSkkOnReport: true,
};

export const DEFAULT_PROGRAMS: Program[] = [
  {
    id: 'prog-a',
    code: 'PAKET_A',
    name: 'Paket A',
    equivalentLevel: 'Setara SD',
    description: 'Program pendidikan kesetaraan tingkat dasar (Kelas 4, 5, dan 6).',
  },
  {
    id: 'prog-b',
    code: 'PAKET_B',
    name: 'Paket B',
    equivalentLevel: 'Setara SMP',
    description: 'Program pendidikan kesetaraan tingkat menengah pertama (Kelas 7, 8, dan 9).',
  },
  {
    id: 'prog-c',
    code: 'PAKET_C',
    name: 'Paket C',
    equivalentLevel: 'Setara SMA',
    description: 'Program pendidikan kesetaraan tingkat menengah atas (Kelas 10, 11, dan 12).',
  },
];

export const DEFAULT_ACADEMIC_YEARS: AcademicYear[] = [
  {
    id: 'ay-2025-genap',
    label: '2025/2026',
    semester: 'Genap',
    status: 'selesai',
    startDate: '2026-01-05',
    endDate: '2026-06-20',
  },
  {
    id: 'ay-2026-ganjil',
    label: '2026/2027',
    semester: 'Ganjil',
    status: 'aktif',
    startDate: '2026-07-13',
    endDate: '2026-12-19',
  },
  {
    id: 'ay-2026-genap',
    label: '2026/2027',
    semester: 'Genap',
    status: 'arsip',
    startDate: '2027-01-04',
    endDate: '2027-06-19',
  },
];

export const DEFAULT_TEACHERS: Teacher[] = [
  {
    id: 'tch-kholidah',
    nip: '',
    nuptk: '4537762663300012',
    fullName: 'Kholidah, S.Pd.',
    gender: 'P',
    birthPlace: 'Kotabaru',
    birthDate: '1984-04-12',
    lastEducation: 'S1 Pendidikan Bahasa Indonesia',
    phone: '0878-8888-8489',
    email: 'kholidah@pkbmmuzakki.sch.id',
    address: 'Jl. Jendral Sudirman RT.07, Kotabaru Hilir',
    status: 'Aktif',
    isHomeroom: false,
  },
  {
    id: 'tch-rahman',
    nip: '',
    nuptk: '7441768669110023',
    fullName: 'Muhammad Rahman, S.Pd.',
    gender: 'L',
    birthPlace: 'Banjarmasin',
    birthDate: '1989-08-21',
    lastEducation: 'S1 Pendidikan Matematika',
    phone: '0852-4910-2211',
    email: 'rahman.tutor@pkbmmuzakki.sch.id',
    address: 'Jl. Veteran KM 2, Kotabaru',
    status: 'Aktif',
    isHomeroom: true,
  },
  {
    id: 'tch-nurhayati',
    nip: '',
    nuptk: '6245770671220018',
    fullName: 'Nurhayati, S.Pd.',
    gender: 'P',
    birthPlace: 'Kotabaru',
    birthDate: '1992-02-17',
    lastEducation: 'S1 Pendidikan Guru Sekolah Dasar',
    phone: '0813-4822-7741',
    email: 'nurhayati@pkbmmuzakki.sch.id',
    address: 'Jl. H. Hasan Basri, Pulau Laut Utara',
    status: 'Aktif',
    isHomeroom: true,
  },
  {
    id: 'tch-fajar',
    nip: '',
    nuptk: '8834772673130041',
    fullName: 'Fajar Hidayat, S.Kom.',
    gender: 'L',
    birthPlace: 'Martapura',
    birthDate: '1994-11-03',
    lastEducation: 'S1 Teknik Informatika',
    phone: '0821-5530-9810',
    email: 'fajar.kom@pkbmmuzakki.sch.id',
    address: 'Jl. Suryagandamana, Kotabaru',
    status: 'Aktif',
    isHomeroom: true,
  },
  {
    id: 'tch-halimah',
    nip: '',
    nuptk: '3952769670220035',
    fullName: 'Siti Halimah, S.E.',
    gender: 'P',
    birthPlace: 'Pagatan',
    birthDate: '1991-06-28',
    lastEducation: 'S1 Pendidikan Ekonomi',
    phone: '0853-8901-3342',
    email: 'halimah@pkbmmuzakki.sch.id',
    address: 'Jl. Brigjen H. Hasan Basri, Kotabaru',
    status: 'Aktif',
    isHomeroom: true,
  },
];

export const DEFAULT_CLASSES: SchoolClass[] = [
  { id: 'cls-4', programId: 'prog-a', name: 'Kelas 4', gradeLevel: 4, phase: 'Fase B', homeroomTeacherId: 'tch-nurhayati', academicYearId: 'ay-2026-ganjil' },
  { id: 'cls-5', programId: 'prog-a', name: 'Kelas 5', gradeLevel: 5, phase: 'Fase C', homeroomTeacherId: 'tch-nurhayati', academicYearId: 'ay-2026-ganjil' },
  { id: 'cls-6', programId: 'prog-a', name: 'Kelas 6', gradeLevel: 6, phase: 'Fase C', homeroomTeacherId: 'tch-nurhayati', academicYearId: 'ay-2026-ganjil' },
  { id: 'cls-7', programId: 'prog-b', name: 'Kelas 7', gradeLevel: 7, phase: 'Fase D', homeroomTeacherId: 'tch-rahman', academicYearId: 'ay-2026-ganjil' },
  { id: 'cls-8', programId: 'prog-b', name: 'Kelas 8', gradeLevel: 8, phase: 'Fase D', homeroomTeacherId: 'tch-rahman', academicYearId: 'ay-2026-ganjil' },
  { id: 'cls-9', programId: 'prog-b', name: 'Kelas 9', gradeLevel: 9, phase: 'Fase D', homeroomTeacherId: 'tch-fajar', academicYearId: 'ay-2026-ganjil' },
  { id: 'cls-10', programId: 'prog-c', name: 'Kelas 10', gradeLevel: 10, phase: 'Fase E', homeroomTeacherId: 'tch-fajar', academicYearId: 'ay-2026-ganjil' },
  { id: 'cls-11', programId: 'prog-c', name: 'Kelas 11', gradeLevel: 11, phase: 'Fase F', homeroomTeacherId: 'tch-halimah', academicYearId: 'ay-2026-ganjil' },
  { id: 'cls-12', programId: 'prog-c', name: 'Kelas 12', gradeLevel: 12, phase: 'Fase F', homeroomTeacherId: 'tch-halimah', academicYearId: 'ay-2026-ganjil' },
];

export const DEFAULT_CURRICULUM_SETTINGS: CurriculumSetting[] = [
  {
    id: 'cur-paket-a',
    programId: 'prog-a',
    curriculumName: 'Kurikulum Pendidikan Kesetaraan Paket A (Fase B–C)',
    regulationRef: 'Permendikbudristek No. 12/2024 jo. Permendikdasmen No. 13/2025, Permendikbudristek No. 21/2022, Permendikdasmen No. 1/2026',
    scaleMin: 0,
    scaleMax: 100,
    kktpThreshold: 70,
    weights: { formative: 25, summative: 25, assignments: 15, practice: 15, project: 10, finalAssessment: 10 },
    predicates: [
      { label: 'A', minScore: 90, maxScore: 100, descriptionPrefix: 'Menunjukkan penguasaan sangat baik dalam' },
      { label: 'B', minScore: 80, maxScore: 89.9, descriptionPrefix: 'Menunjukkan penguasaan baik dalam' },
      { label: 'C', minScore: 70, maxScore: 79.9, descriptionPrefix: 'Menunjukkan penguasaan cukup dalam' },
      { label: 'D', minScore: 0, maxScore: 69.9, descriptionPrefix: 'Memerlukan pendampingan lebih lanjut dalam' },
    ],
    useNumericScore: true,
    usePredicate: true,
  },
  {
    id: 'cur-paket-b',
    programId: 'prog-b',
    curriculumName: 'Kurikulum Pendidikan Kesetaraan Paket B (Fase D)',
    regulationRef: 'Permendikbudristek No. 12/2024 jo. Permendikdasmen No. 13/2025, Permendikbudristek No. 21/2022, Permendikdasmen No. 1/2026',
    scaleMin: 0,
    scaleMax: 100,
    kktpThreshold: 72,
    weights: { formative: 20, summative: 25, assignments: 15, practice: 15, project: 15, finalAssessment: 10 },
    predicates: [
      { label: 'A', minScore: 90, maxScore: 100, descriptionPrefix: 'Menunjukkan penguasaan sangat baik dalam' },
      { label: 'B', minScore: 80, maxScore: 89.9, descriptionPrefix: 'Menunjukkan penguasaan baik dalam' },
      { label: 'C', minScore: 72, maxScore: 79.9, descriptionPrefix: 'Menunjukkan penguasaan cukup dalam' },
      { label: 'D', minScore: 0, maxScore: 71.9, descriptionPrefix: 'Memerlukan pendampingan lebih lanjut dalam' },
    ],
    useNumericScore: true,
    usePredicate: true,
  },
  {
    id: 'cur-paket-c',
    programId: 'prog-c',
    curriculumName: 'Kurikulum Pendidikan Kesetaraan Paket C (Fase E–F)',
    regulationRef: 'Permendikbudristek No. 12/2024 jo. Permendikdasmen No. 13/2025, Permendikbudristek No. 21/2022, Permendikdasmen No. 1/2026',
    scaleMin: 0,
    scaleMax: 100,
    kktpThreshold: 75,
    weights: { formative: 20, summative: 25, assignments: 15, practice: 10, project: 15, finalAssessment: 15 },
    predicates: [
      { label: 'A', minScore: 91, maxScore: 100, descriptionPrefix: 'Menunjukkan penguasaan sangat baik dalam' },
      { label: 'B', minScore: 82, maxScore: 90.9, descriptionPrefix: 'Menunjukkan penguasaan baik dalam' },
      { label: 'C', minScore: 75, maxScore: 81.9, descriptionPrefix: 'Menunjukkan penguasaan cukup dalam' },
      { label: 'D', minScore: 0, maxScore: 74.9, descriptionPrefix: 'Memerlukan pendampingan lebih lanjut dalam' },
    ],
    useNumericScore: true,
    usePredicate: true,
  },
];

function buildSubjectsForSeed(): Subject[] {
  const list: Subject[] = [];

  // Paket A (Kelas 4, 5, 6)
  const paketAClasses = [
    { id: 'cls-4', phase: 'Fase B' },
    { id: 'cls-5', phase: 'Fase C' },
    { id: 'cls-6', phase: 'Fase C' },
  ];
  const paketASpecs = [
    { code: 'PA-PAI', name: 'Pendidikan Agama dan Budi Pekerti', group: 'struktur_kurikulum' as const, skk: 2, teacherId: 'tch-nurhayati', cp: 'Memahami nilai keimanan, akhlak mulia, dan praktik ibadah harian sesuai usia.' },
    { code: 'PA-PP', name: 'Pendidikan Pancasila', group: 'struktur_kurikulum' as const, skk: 2, teacherId: 'tch-nurhayati', cp: 'Mengenali identitas diri, aturan keluarga/lingkungan, dan nilai-nilai Pancasila.' },
    { code: 'PA-IND', name: 'Bahasa Indonesia', group: 'struktur_kurikulum' as const, skk: 4, teacherId: 'tch-kholidah', cp: 'Menyimak, membaca teks informatif/narasi sederhana, serta menulis kalimat efektif.' },
    { code: 'PA-MAT', name: 'Matematika', group: 'struktur_kurikulum' as const, skk: 4, teacherId: 'tch-rahman', cp: 'Memahami bilangan cacah, pecahan dasar, pengukuran, serta penyajian data sederhana.' },
    { code: 'PA-IPAS', name: 'Ilmu Pengetahuan Alam dan Sosial (IPAS)', group: 'struktur_kurikulum' as const, skk: 3, teacherId: 'tch-nurhayati', cp: 'Mengamati fenomena alam sekitar, ekosistem pesisir, dan interaksi sosial masyarakat.' },
    { code: 'PA-SBK', name: 'Seni dan Budaya', group: 'struktur_kurikulum' as const, skk: 2, teacherId: 'tch-nurhayati', cp: 'Mengekspresikan karya seni rupa dan budaya daerah Kalimantan Selatan.' },
    { code: 'PA-PJOK', name: 'Pendidikan Jasmani, Olahraga, dan Kesehatan', group: 'struktur_kurikulum' as const, skk: 2, teacherId: 'tch-rahman', cp: 'Mempraktikkan gerak dasar lokomotor dan pola hidup sehat.' },
    { code: 'PA-ML', name: 'Muatan Lokal Bahasa & Budaya Banjar', group: 'muatan_lokal' as const, skk: 1, teacherId: 'tch-nurhayati', cp: 'Menggunakan ungkapan sopan santun dan mengenal kearifan lokal Kotabaru.' },
  ];

  for (const cls of paketAClasses) {
    paketASpecs.forEach((sp, idx) => {
      list.push({
        id: `sub-${cls.id}-${sp.code.toLowerCase()}`,
        programId: 'prog-a',
        classId: cls.id,
        code: sp.code,
        name: sp.name,
        group: sp.group,
        phase: cls.phase,
        skk: sp.skk,
        teacherId: sp.teacherId,
        displayOrder: idx + 1,
        learningOutcome: sp.cp,
        learningObjectives: [
          `Menguasai konsep dasar ${sp.name}`,
          `Menerapkan ${sp.name} dalam kehidupan sehari-hari`,
        ],
      });
    });
  }

  // Paket B (Kelas 7, 8, 9)
  const paketBClasses = ['cls-7', 'cls-8', 'cls-9'];
  const paketBSpecs = [
    { code: 'PB-PAI', name: 'Pendidikan Agama dan Budi Pekerti', group: 'struktur_kurikulum' as const, skk: 2, teacherId: 'tch-nurhayati', cp: 'Menganalisis ajaran agama serta menerapkannya dalam etika pergaulan dan kemandirian.' },
    { code: 'PB-PP', name: 'Pendidikan Pancasila', group: 'struktur_kurikulum' as const, skk: 2, teacherId: 'tch-halimah', cp: 'Memahami konstitusi, hak dan kewajiban warga negara, serta kebinekaan.' },
    { code: 'PB-IND', name: 'Bahasa Indonesia', group: 'struktur_kurikulum' as const, skk: 4, teacherId: 'tch-kholidah', cp: 'Menganalisis teks eksposisi, berita, serta menyusun gagasan tertulis secara logis.' },
    { code: 'PB-MAT', name: 'Matematika', group: 'struktur_kurikulum' as const, skk: 4, teacherId: 'tch-rahman', cp: 'Menyelesaikan operasi aljabar, persamaan linear, geometri bangun ruang, dan statistika.' },
    { code: 'PB-IPA', name: 'Ilmu Pengetahuan Alam (IPA)', group: 'struktur_kurikulum' as const, skk: 3, teacherId: 'tch-rahman', cp: 'Menyelidiki zat, energi, sistem organ manusia, dan ekologi lingkungan.' },
    { code: 'PB-IPS', name: 'Ilmu Pengetahuan Sosial (IPS)', group: 'struktur_kurikulum' as const, skk: 3, teacherId: 'tch-halimah', cp: 'Memahami dinamika sosial, aktivitas ekonomi kerakyatan, dan sejarah lokal.' },
    { code: 'PB-ING', name: 'Bahasa Inggris', group: 'struktur_kurikulum' as const, skk: 3, teacherId: 'tch-kholidah', cp: 'Berkomunikasi lisan dan tulisan menggunakan teks fungsional dan deskriptif sederhana.' },
    { code: 'PB-INF', name: 'Informatika', group: 'struktur_kurikulum' as const, skk: 2, teacherId: 'tch-fajar', cp: 'Mengoperasikan perangkat pengolah kata, angka, dan literasi keamanan digital.' },
    { code: 'PB-ML', name: 'Muatan Lokal Kearifan Pesisir Kotabaru', group: 'muatan_lokal' as const, skk: 1, teacherId: 'tch-halimah', cp: 'Mengenal potensi sumber daya maritim dan ekonomi kreatif daerah Kotabaru.' },
  ];

  for (const clsId of paketBClasses) {
    paketBSpecs.forEach((sp, idx) => {
      list.push({
        id: `sub-${clsId}-${sp.code.toLowerCase()}`,
        programId: 'prog-b',
        classId: clsId,
        code: sp.code,
        name: sp.name,
        group: sp.group,
        phase: 'Fase D',
        skk: sp.skk,
        teacherId: sp.teacherId,
        displayOrder: idx + 1,
        learningOutcome: sp.cp,
        learningObjectives: [
          `Menganalisis materi inti ${sp.name}`,
          `Menyajikan hasil belajar ${sp.name} secara mandiri`,
        ],
      });
    });
  }

  // Paket C (Kelas 10 Fase E, Kelas 11 & 12 Fase F)
  const paketCClasses = [
    { id: 'cls-10', phase: 'Fase E' },
    { id: 'cls-11', phase: 'Fase F' },
    { id: 'cls-12', phase: 'Fase F' },
  ];
  const paketCSpecs = [
    { code: 'PC-PAI', name: 'Pendidikan Agama dan Budi Pekerti', group: 'struktur_kurikulum' as const, skk: 2, teacherId: 'tch-nurhayati', cp: 'Menginternalisasi nilai spiritualitas, integritas moral, dan tanggung jawab sosial dewasa muda.' },
    { code: 'PC-PP', name: 'Pendidikan Pancasila', group: 'struktur_kurikulum' as const, skk: 2, teacherId: 'tch-halimah', cp: 'Mengevaluasi praktik demokrasi, hukum, dan peran warga negara di era global.' },
    { code: 'PC-IND', name: 'Bahasa Indonesia', group: 'struktur_kurikulum' as const, skk: 4, teacherId: 'tch-kholidah', cp: 'Memproduksi teks argumentasi, laporan hasil observasi, dan karya tulis ilmiah populer.' },
    { code: 'PC-MAT', name: 'Matematika', group: 'struktur_kurikulum' as const, skk: 4, teacherId: 'tch-rahman', cp: 'Menerapkan fungsi, trigonometri, statistika inferensial dasar, dan pemodelan masalah nyata.' },
    { code: 'PC-ING', name: 'Bahasa Inggris', group: 'struktur_kurikulum' as const, skk: 3, teacherId: 'tch-kholidah', cp: 'Menyusun teks analitis, surat formal, dan presentasi lisan berbahasa Inggris.' },
    { code: 'PC-SEJ', name: 'Sejarah', group: 'struktur_kurikulum' as const, skk: 2, teacherId: 'tch-halimah', cp: 'Merefleksikan peristiwa sejarah Indonesia untuk membangun kesadaran kebangsaan.' },
    { code: 'PC-EKO', name: 'Ekonomi dan Kewirausahaan Terapan', group: 'struktur_kurikulum' as const, skk: 3, teacherId: 'tch-halimah', cp: 'Menganalisis mekanisme pasar, manajemen keuangan usaha kecil, dan akuntansi dasar.' },
    { code: 'PC-SOS', name: 'Sosiologi', group: 'struktur_kurikulum' as const, skk: 3, teacherId: 'tch-halimah', cp: 'Menganalisis perubahan sosial, pemberdayaan komunitas, dan resolusi konflik.' },
    { code: 'PC-INF', name: 'Informatika & Teknologi Digital', group: 'struktur_kurikulum' as const, skk: 3, teacherId: 'tch-fajar', cp: 'Mengolah data spreadsheet tingkat lanjut, desain dokumen kerja, dan etika digital.' },
    { code: 'PC-ML', name: 'Muatan Lokal Ekonomi Maritim Kotabaru', group: 'muatan_lokal' as const, skk: 2, teacherId: 'tch-halimah', cp: 'Mengembangkan rencana usaha berbasis potensi kelautan dan perdagangan lokal.' },
  ];

  for (const cls of paketCClasses) {
    paketCSpecs.forEach((sp, idx) => {
      list.push({
        id: `sub-${cls.id}-${sp.code.toLowerCase()}`,
        programId: 'prog-c',
        classId: cls.id,
        code: sp.code,
        name: sp.name,
        group: sp.group,
        phase: cls.phase,
        skk: sp.skk,
        teacherId: sp.teacherId,
        displayOrder: idx + 1,
        learningOutcome: sp.cp,
        learningObjectives: [
          `Mengevaluasi konsep kunci ${sp.name}`,
          `Mengaplikasikan ${sp.name} pada proyek kontekstual`,
        ],
      });
    });
  }

  return list;
}

export const DEFAULT_STUDENTS: Student[] = [
  {
    id: 'stu-a4-01',
    nis: '20260401',
    nisn: '0154829101',
    fullName: 'Muhammad Rizky Pratama',
    gender: 'L',
    birthPlace: 'Kotabaru',
    birthDate: '2015-05-14',
    religion: 'Islam',
    address: 'Jl. Brigjen H. Hasan Basri RT.03, Kotabaru Hilir',
    fatherName: 'Suherman',
    motherName: 'Rahmawati',
    parentJob: 'Nelayan',
    parentPhone: '0852-4810-1122',
    programId: 'prog-a',
    classId: 'cls-4',
    phase: 'Fase B',
    entryYear: '2026',
    status: 'Aktif',
  },
  {
    id: 'stu-a5-01',
    nis: '20250501',
    nisn: '0143918202',
    fullName: 'Aulia Putri Ramadhani',
    gender: 'P',
    birthPlace: 'Kotabaru',
    birthDate: '2014-07-22',
    religion: 'Islam',
    address: 'Jl. Pangeran Diponegoro RT.04, Baharu Selatan',
    fatherName: 'Hendra Wijaya',
    motherName: 'Kartini',
    parentJob: 'Pedagang',
    parentPhone: '0812-5100-4421',
    programId: 'prog-a',
    classId: 'cls-5',
    phase: 'Fase C',
    entryYear: '2025',
    status: 'Aktif',
  },
  {
    id: 'stu-a6-01',
    nis: '20240601',
    nisn: '0132817303',
    fullName: 'Bagas Adi Nugroho',
    gender: 'L',
    birthPlace: 'Banjarmasin',
    birthDate: '2013-02-09',
    religion: 'Islam',
    address: 'Jl. Veteran RT.02, Dirgahayu, Pulau Laut Utara',
    fatherName: 'Slamet Riyadi',
    motherName: 'Siti Aminah',
    parentJob: 'Karyawan Swasta',
    parentPhone: '0853-4511-2209',
    programId: 'prog-a',
    classId: 'cls-6',
    phase: 'Fase C',
    entryYear: '2024',
    status: 'Aktif',
  },
  {
    id: 'stu-b7-01',
    nis: '20260701',
    nisn: '0129485704',
    fullName: 'Nadia Safitri',
    gender: 'P',
    birthPlace: 'Kotabaru',
    birthDate: '2012-09-18',
    religion: 'Islam',
    address: 'Jl. Jendral Sudirman RT.05, Kotabaru Hilir',
    fatherName: 'M. Yusuf',
    motherName: 'Mariana',
    parentJob: 'Wiraswasta',
    parentPhone: '0813-4890-7712',
    programId: 'prog-b',
    classId: 'cls-7',
    phase: 'Fase D',
    entryYear: '2026',
    status: 'Aktif',
  },
  {
    id: 'stu-b8-01',
    nis: '20250801',
    nisn: '0118374605',
    fullName: 'Ahmad Fauzan Hakim',
    gender: 'L',
    birthPlace: 'Kotabaru',
    birthDate: '2011-11-27',
    religion: 'Islam',
    address: 'Jl. H. Agus Salim RT.01, Kotabaru Tengah',
    fatherName: 'Abdul Hakim',
    motherName: 'Norhayati',
    parentJob: 'Petani',
    parentPhone: '0852-4988-3310',
    programId: 'prog-b',
    classId: 'cls-8',
    phase: 'Fase D',
    entryYear: '2025',
    status: 'Aktif',
  },
  {
    id: 'stu-b9-01',
    nis: '20240901',
    nisn: '0107263506',
    fullName: 'Rina Kusuma Wardani',
    gender: 'P',
    birthPlace: 'Pagatan',
    birthDate: '2010-03-11',
    religion: 'Islam',
    address: 'Jl. Patmaraga RT.08, Baharu Utara',
    fatherName: 'Bambang Susilo',
    motherName: 'Endang Lestari',
    parentJob: 'Pedagang',
    parentPhone: '0821-5409-8821',
    programId: 'prog-b',
    classId: 'cls-9',
    phase: 'Fase D',
    entryYear: '2024',
    status: 'Aktif',
  },
  {
    id: 'stu-c10-01',
    nis: '20261001',
    nisn: '0096152407',
    fullName: 'Dian Permatasari',
    gender: 'P',
    birthPlace: 'Kotabaru',
    birthDate: '2009-06-05',
    religion: 'Islam',
    address: 'Jl. Suryagandamana RT.06, Kotabaru Tengah',
    fatherName: 'Zulkifli',
    motherName: 'Masnah',
    parentJob: 'Wiraswasta',
    parentPhone: '0812-5421-9033',
    programId: 'prog-c',
    classId: 'cls-10',
    phase: 'Fase E',
    entryYear: '2026',
    status: 'Aktif',
  },
  {
    id: 'stu-c11-01',
    nis: '20251101',
    nisn: '0085041308',
    fullName: 'Hendra Saputra',
    gender: 'L',
    birthPlace: 'Kotabaru',
    birthDate: '2008-01-30',
    religion: 'Islam',
    address: 'Jl. Raya Stagen KM 6, Pulau Laut Utara',
    fatherName: 'Arifin',
    motherName: 'Salma',
    parentJob: 'Nelayan',
    parentPhone: '0852-4877-6120',
    programId: 'prog-c',
    classId: 'cls-11',
    phase: 'Fase F',
    entryYear: '2025',
    status: 'Aktif',
  },
  {
    id: 'stu-c12-01',
    nis: '20241201',
    nisn: '0074930209',
    fullName: 'Siti Fatimah Az-Zahra',
    gender: 'P',
    birthPlace: 'Kotabaru',
    birthDate: '2007-08-15',
    religion: 'Islam',
    address: 'Jl. Jendral Sudirman RT.07, Kotabaru Hilir',
    fatherName: 'H. Muhammad Ali',
    motherName: 'Hj. Rohana',
    parentJob: 'Pedagang',
    parentPhone: '0813-4821-5504',
    programId: 'prog-c',
    classId: 'cls-12',
    phase: 'Fase F',
    entryYear: '2024',
    status: 'Aktif',
  },
];

export function createInitialDataset(): AcademicDataset {
  const subjects = buildSubjectsForSeed();
  const activeAyId = 'ay-2026-ganjil';

  // Seed realistic initial grades for active academic year so reports work out of the box
  const grades = DEFAULT_STUDENTS.flatMap((stu, sIdx) => {
    const classSubjects = subjects.filter(
      (sub) => sub.classId === stu.classId && sub.programId === stu.programId
    );
    return classSubjects.map((sub, subIdx) => {
      const base = 78 + ((sIdx * 3 + subIdx * 2) % 16);
      const finalScore = Math.min(95, base);
      const predicate = finalScore >= 90 ? 'A' : finalScore >= 80 ? 'B' : 'C';
      return {
        id: `grd_${stu.id}_${sub.id}_${activeAyId}`,
        studentId: stu.id,
        subjectId: sub.id,
        classId: stu.classId,
        academicYearId: activeAyId,
        formative: finalScore - 1,
        summative: finalScore + 1,
        assignments: finalScore,
        practice: finalScore,
        project: finalScore - 2,
        finalAssessment: finalScore,
        finalScore,
        predicate,
        competencyDescription: `Peserta didik telah menguasai ${sub.name} dengan baik (${sub.learningObjectives[0] ?? 'kompetensi inti'}), serta perlu terus mengasah ketelitian dalam penerapan proyek mandiri.`,
        updatedBy: 'seed',
        updatedAt: '2026-12-01T08:00:00.000Z',
      };
    });
  });

  const empowerments = DEFAULT_STUDENTS.map((stu, idx) => ({
    id: `emp_${stu.id}_${activeAyId}`,
    studentId: stu.id,
    academicYearId: activeAyId,
    activityName: 'Pembinaan Kemandirian & Partisipasi Komunitas Belajar',
    aspect: idx % 2 === 0 ? 'Kemandirian' : 'Tanggung jawab',
    scoreOrPredicate: 'Baik',
    developmentDescription:
      'Menunjukkan inisiatif yang konsisten saat menyelesaikan tugas belajar mandiri dan aktif berdiskusi bersama tutor.',
    mentorTeacherId: 'tch-rahman',
  }));

  const skills = DEFAULT_STUDENTS.map((stu, idx) => ({
    id: `skl_${stu.id}_${activeAyId}`,
    studentId: stu.id,
    academicYearId: activeAyId,
    skillName:
      stu.programId === 'prog-a'
        ? 'Keterampilan Fungsional & Kerajinan Tangan'
        : stu.programId === 'prog-b'
        ? 'Komputer Perkantoran Dasar'
        : 'Kewirausahaan Digital & Pengolahan Produk Lokal',
    material:
      stu.programId === 'prog-a'
        ? 'Pembuatan karya daur ulang ramah lingkungan'
        : stu.programId === 'prog-b'
        ? 'Pengolahan dokumen surat dan tabel data sederhana'
        : 'Perencanaan usaha mikro dan pemasaran produk pesisir Kotabaru',
    practiceScore: 84 + (idx % 8),
    projectScore: 86 + (idx % 7),
    productNote: 'Portofolio praktik diselesaikan tepat waktu dan rapi.',
    predicate: 'Baik',
    competencyDescription:
      'Mampu mempraktikkan keterampilan vokasional sesuai instruksi kerja dengan hasil produk yang layak guna.',
  }));

  const cocurriculars = DEFAULT_STUDENTS.map((stu) => ({
    id: `coc_${stu.id}_${activeAyId}`,
    studentId: stu.id,
    academicYearId: activeAyId,
    activityName: 'Aksi Peduli Lingkungan Pesisir Kotabaru',
    themeOrObjective: 'Penguatan kepedulian ekologis dan kolaborasi lintas kelompok belajar',
    description:
      'Kegiatan kokurikuler terintegrasi berupa observasi kebersihan lingkungan sekitar PKBM dan penyusunan poster edukasi warga.',
    period: 'Oktober – November 2026',
    outcome: 'Peserta didik aktif berkontribusi dalam pengumpulan data lapangan dan presentasi kelompok.',
  }));

  const extracurriculars = DEFAULT_STUDENTS.slice(0, 5).map((stu) => ({
    id: `ext_${stu.id}_${activeAyId}`,
    studentId: stu.id,
    academicYearId: activeAyId,
    activityName: 'Pramuka & Kepemimpinan Muda',
    predicate: 'Baik',
    notes: 'Mengikuti kegiatan kepramukaan dan kerja bakti secara tertib.',
  }));

  const attendance = DEFAULT_STUDENTS.map((stu, idx) => ({
    id: `att_${stu.id}_${activeAyId}`,
    studentId: stu.id,
    classId: stu.classId,
    academicYearId: activeAyId,
    sickDays: idx % 3,
    excusedDays: idx % 2,
    unexcusedDays: idx === 4 ? 1 : 0,
  }));

  const homeroomNotes = DEFAULT_STUDENTS.map((stu) => ({
    id: `note_${stu.id}_${activeAyId}`,
    studentId: stu.id,
    academicYearId: activeAyId,
    developmentSummary:
      'Perkembangan akademik dan kedisiplinan selama semester ganjil berjalan baik dan menunjukkan kemauan belajar yang kuat.',
    disciplineNote: 'Hadir tepat waktu pada sesi tatap muka dan tutorial.',
    responsibilityNote: 'Menyelesaikan modul tugas secara bertanggung jawab.',
    strengths: 'Komunikatif dan tekun dalam kegiatan praktik keterampilan.',
    improvementsNeeded: 'Perlu meningkatkan latihan pemahaman bacaan dan manajemen waktu belajar.',
    nextSemesterAdvice: 'Pertahankan semangat belajar dan manfaatkan jam bimbingan tutor secara optimal.',
    authorTeacherId: 'tch-rahman',
  }));

  const reportCards = DEFAULT_STUDENTS.map((stu, idx) => ({
    id: `rc_${stu.id}_${activeAyId}`,
    studentId: stu.id,
    classId: stu.classId,
    programId: stu.programId,
    academicYearId: activeAyId,
    status:
      idx < 3
        ? ('final' as const)
        : idx < 6
        ? ('disetujui' as const)
        : idx < 7
        ? ('sedang_diperiksa' as const)
        : ('draft' as const),
    locked: idx < 3,
    updatedAt: '2026-12-02T10:00:00.000Z',
  }));

  return {
    institution: DEFAULT_INSTITUTION,
    academicYears: DEFAULT_ACADEMIC_YEARS,
    programs: DEFAULT_PROGRAMS,
    classes: DEFAULT_CLASSES,
    curriculumSettings: DEFAULT_CURRICULUM_SETTINGS,
    subjects,
    teachers: DEFAULT_TEACHERS,
    students: DEFAULT_STUDENTS,
    grades,
    empowerments,
    skills,
    cocurriculars,
    extracurriculars,
    attendance,
    homeroomNotes,
    promotionDecisions: [],
    reportCards,
    users: [
      {
        uid: 'admin-bootstrap',
        displayName: 'Administrator PKBM Muzakki',
        email: 'yysnthm@gmail.com',
        role: 'admin',
        active: true,
      },
      {
        uid: 'kepala-kholidah',
        displayName: 'Kholidah, S.Pd.',
        email: 'kholidah@pkbmmuzakki.sch.id',
        role: 'kepala_pkbm',
        teacherId: 'tch-kholidah',
        active: true,
      },
      {
        uid: 'wali-rahman',
        displayName: 'Muhammad Rahman, S.Pd.',
        email: 'rahman.tutor@pkbmmuzakki.sch.id',
        role: 'wali_kelas',
        teacherId: 'tch-rahman',
        assignedClassIds: ['cls-7', 'cls-8'],
        active: true,
      },
      {
        uid: 'guru-fajar',
        displayName: 'Fajar Hidayat, S.Kom.',
        email: 'fajar.kom@pkbmmuzakki.sch.id',
        role: 'guru',
        teacherId: 'tch-fajar',
        assignedClassIds: ['cls-9', 'cls-10'],
        active: true,
      },
    ],
    auditLogs: [
      {
        id: 'log-init-1',
        actorUid: 'admin-bootstrap',
        actorName: 'Administrator PKBM Muzakki',
        action: 'INISIALISASI_SISTEM',
        entityType: 'institution_settings',
        entityId: 'main',
        detail: 'Inisialisasi data identitas resmi PKBM Muzakki Kotabaru Tahun Pelajaran 2026/2027.',
        createdAt: '2026-12-01T07:30:00.000Z',
      },
    ],
    empowermentAspects: [
      'Kemandirian',
      'Kepercayaan diri',
      'Komunikasi',
      'Partisipasi sosial',
      'Tanggung jawab',
      'Pemecahan masalah',
      'Pengembangan diri',
    ],
  };
}
