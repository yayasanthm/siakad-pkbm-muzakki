-- Skema Referensi PostgreSQL / Supabase untuk SIAKAD & Raport Digital PKBM Muzakki Kotabaru
-- Catatan: Pada runtime AI Studio aktif, aplikasi menggunakan Cloud Firestore & Firebase Auth.
-- Berkas migrasi ini disediakan sebagai referensi skema relasional lengkap untuk repositori GitHub.

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TABLE IF NOT EXISTS institution_settings (
  id TEXT PRIMARY KEY DEFAULT 'main',
  name TEXT NOT NULL DEFAULT 'PKBM MUZAKKI',
  display_name TEXT NOT NULL DEFAULT 'PKBM MUZAKKI KOTABARU',
  npsn TEXT NOT NULL DEFAULT '',
  address TEXT NOT NULL,
  postal_code TEXT NOT NULL DEFAULT '',
  phone TEXT NOT NULL DEFAULT '0878-8888-8489',
  email TEXT NOT NULL DEFAULT '',
  principal_name TEXT NOT NULL DEFAULT 'Kholidah, S.Pd.',
  principal_nip TEXT DEFAULT '',
  logo_path TEXT NOT NULL DEFAULT '/assets/aistudio/logo_pkbm_32f2ac04.jpg',
  report_place TEXT NOT NULL DEFAULT 'Kotabaru',
  report_issue_date DATE,
  show_extracurricular_on_report BOOLEAN NOT NULL DEFAULT TRUE,
  show_phase_on_report BOOLEAN NOT NULL DEFAULT TRUE,
  show_skk_on_report BOOLEAN NOT NULL DEFAULT TRUE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS academic_years (
  id TEXT PRIMARY KEY,
  label TEXT NOT NULL,
  semester TEXT NOT NULL CHECK (semester IN ('Ganjil', 'Genap')),
  status TEXT NOT NULL CHECK (status IN ('aktif', 'selesai', 'arsip')),
  start_date DATE,
  end_date DATE
);

CREATE TABLE IF NOT EXISTS programs (
  id TEXT PRIMARY KEY,
  code TEXT NOT NULL UNIQUE CHECK (code IN ('PAKET_A', 'PAKET_B', 'PAKET_C')),
  name TEXT NOT NULL,
  equivalent_level TEXT NOT NULL,
  description TEXT
);

CREATE TABLE IF NOT EXISTS teachers (
  id TEXT PRIMARY KEY,
  nip TEXT,
  nuptk TEXT,
  full_name TEXT NOT NULL,
  gender CHAR(1) NOT NULL CHECK (gender IN ('L', 'P')),
  birth_place TEXT,
  birth_date DATE,
  last_education TEXT,
  phone TEXT,
  email TEXT,
  address TEXT,
  status TEXT NOT NULL CHECK (status IN ('Aktif', 'Nonaktif')),
  is_homeroom BOOLEAN DEFAULT FALSE
);

CREATE TABLE IF NOT EXISTS classes (
  id TEXT PRIMARY KEY,
  program_id TEXT NOT NULL REFERENCES programs(id),
  name TEXT NOT NULL,
  grade_level INTEGER NOT NULL,
  phase TEXT NOT NULL,
  homeroom_teacher_id TEXT REFERENCES teachers(id),
  academic_year_id TEXT REFERENCES academic_years(id)
);

CREATE TABLE IF NOT EXISTS curriculum_settings (
  id TEXT PRIMARY KEY,
  program_id TEXT NOT NULL REFERENCES programs(id),
  curriculum_name TEXT NOT NULL,
  regulation_ref TEXT NOT NULL,
  scale_min NUMERIC(5,2) NOT NULL DEFAULT 0,
  scale_max NUMERIC(5,2) NOT NULL DEFAULT 100,
  kktp_threshold NUMERIC(5,2) NOT NULL DEFAULT 70,
  weights JSONB NOT NULL,
  predicates JSONB NOT NULL,
  use_numeric_score BOOLEAN NOT NULL DEFAULT TRUE,
  use_predicate BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS subjects (
  id TEXT PRIMARY KEY,
  program_id TEXT NOT NULL REFERENCES programs(id),
  class_id TEXT NOT NULL REFERENCES classes(id),
  code TEXT NOT NULL,
  name TEXT NOT NULL,
  subject_group TEXT NOT NULL,
  phase TEXT NOT NULL,
  skk INTEGER NOT NULL DEFAULT 2,
  teacher_id TEXT REFERENCES teachers(id),
  display_order INTEGER NOT NULL DEFAULT 1,
  learning_outcome TEXT NOT NULL,
  learning_objectives JSONB NOT NULL DEFAULT '[]'::jsonb
);

CREATE TABLE IF NOT EXISTS students (
  id TEXT PRIMARY KEY,
  nis TEXT NOT NULL UNIQUE,
  nisn TEXT NOT NULL UNIQUE,
  full_name TEXT NOT NULL,
  gender CHAR(1) NOT NULL CHECK (gender IN ('L', 'P')),
  birth_place TEXT,
  birth_date DATE,
  religion TEXT,
  address TEXT,
  father_name TEXT,
  mother_name TEXT,
  parent_job TEXT,
  parent_phone TEXT,
  program_id TEXT NOT NULL REFERENCES programs(id),
  class_id TEXT NOT NULL REFERENCES classes(id),
  phase TEXT NOT NULL,
  entry_year TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('Aktif', 'Lulus', 'Pindah', 'Keluar'))
);

CREATE TABLE IF NOT EXISTS grades (
  id TEXT PRIMARY KEY,
  student_id TEXT NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  subject_id TEXT NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
  class_id TEXT NOT NULL REFERENCES classes(id),
  academic_year_id TEXT NOT NULL REFERENCES academic_years(id),
  formative NUMERIC(5,2) NOT NULL DEFAULT 0,
  summative NUMERIC(5,2) NOT NULL DEFAULT 0,
  assignments NUMERIC(5,2) NOT NULL DEFAULT 0,
  practice NUMERIC(5,2) NOT NULL DEFAULT 0,
  project NUMERIC(5,2) NOT NULL DEFAULT 0,
  final_assessment NUMERIC(5,2) NOT NULL DEFAULT 0,
  final_score NUMERIC(5,2) NOT NULL DEFAULT 0,
  predicate TEXT NOT NULL,
  competency_description TEXT NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (student_id, subject_id, academic_year_id)
);

CREATE TABLE IF NOT EXISTS empowerments (
  id TEXT PRIMARY KEY,
  student_id TEXT NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  academic_year_id TEXT NOT NULL REFERENCES academic_years(id),
  activity_name TEXT NOT NULL,
  aspect TEXT NOT NULL,
  score_or_predicate TEXT NOT NULL,
  development_description TEXT NOT NULL,
  mentor_teacher_id TEXT REFERENCES teachers(id)
);

CREATE TABLE IF NOT EXISTS skills_assessments (
  id TEXT PRIMARY KEY,
  student_id TEXT NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  academic_year_id TEXT NOT NULL REFERENCES academic_years(id),
  skill_name TEXT NOT NULL,
  material TEXT NOT NULL,
  practice_score NUMERIC(5,2) NOT NULL DEFAULT 0,
  project_score NUMERIC(5,2) NOT NULL DEFAULT 0,
  product_note TEXT NOT NULL,
  predicate TEXT NOT NULL,
  competency_description TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS cocurricular_activities (
  id TEXT PRIMARY KEY,
  student_id TEXT NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  academic_year_id TEXT NOT NULL REFERENCES academic_years(id),
  activity_name TEXT NOT NULL,
  theme_or_objective TEXT NOT NULL,
  description TEXT NOT NULL,
  period TEXT NOT NULL,
  outcome TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS extracurricular_assessments (
  id TEXT PRIMARY KEY,
  student_id TEXT NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  academic_year_id TEXT NOT NULL REFERENCES academic_years(id),
  activity_name TEXT NOT NULL,
  predicate TEXT NOT NULL,
  notes TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS attendance (
  id TEXT PRIMARY KEY,
  student_id TEXT NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  class_id TEXT NOT NULL REFERENCES classes(id),
  academic_year_id TEXT NOT NULL REFERENCES academic_years(id),
  sick_days INTEGER NOT NULL DEFAULT 0,
  excused_days INTEGER NOT NULL DEFAULT 0,
  unexcused_days INTEGER NOT NULL DEFAULT 0,
  monthly_breakdown JSONB,
  UNIQUE (student_id, academic_year_id)
);

CREATE TABLE IF NOT EXISTS homeroom_notes (
  id TEXT PRIMARY KEY,
  student_id TEXT NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  academic_year_id TEXT NOT NULL REFERENCES academic_years(id),
  development_summary TEXT NOT NULL,
  discipline_note TEXT NOT NULL,
  responsibility_note TEXT NOT NULL,
  strengths TEXT NOT NULL,
  improvements_needed TEXT NOT NULL,
  next_semester_advice TEXT NOT NULL,
  author_teacher_id TEXT REFERENCES teachers(id),
  UNIQUE (student_id, academic_year_id)
);

CREATE TABLE IF NOT EXISTS promotion_decisions (
  id TEXT PRIMARY KEY,
  student_id TEXT NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  academic_year_id TEXT NOT NULL REFERENCES academic_years(id),
  recommendation TEXT NOT NULL,
  decision TEXT NOT NULL,
  target_class_label TEXT NOT NULL,
  approved_by_principal BOOLEAN NOT NULL DEFAULT FALSE,
  approved_at TIMESTAMPTZ,
  UNIQUE (student_id, academic_year_id)
);

CREATE TABLE IF NOT EXISTS report_cards (
  id TEXT PRIMARY KEY,
  student_id TEXT NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  class_id TEXT NOT NULL REFERENCES classes(id),
  program_id TEXT NOT NULL REFERENCES programs(id),
  academic_year_id TEXT NOT NULL REFERENCES academic_years(id),
  status TEXT NOT NULL,
  locked BOOLEAN NOT NULL DEFAULT FALSE,
  revision_note TEXT,
  snapshot JSONB,
  drive_file_id TEXT,
  drive_web_view_link TEXT,
  published_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (student_id, academic_year_id)
);

CREATE TABLE IF NOT EXISTS users (
  uid TEXT PRIMARY KEY,
  display_name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  role TEXT NOT NULL CHECK (role IN ('admin', 'kepala_pkbm', 'guru', 'wali_kelas')),
  teacher_id TEXT REFERENCES teachers(id),
  assigned_class_ids JSONB,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS audit_logs (
  id TEXT PRIMARY KEY,
  actor_uid TEXT NOT NULL,
  actor_name TEXT NOT NULL,
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT NOT NULL,
  detail TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
