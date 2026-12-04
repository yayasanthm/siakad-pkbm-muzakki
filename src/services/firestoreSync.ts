import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  setDoc,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { createInitialDataset } from '../data/seedData';
import type { AcademicDataset, UserProfile } from '../types/academic';

const PREVIEW_STORAGE_KEY = 'pkbm_muzakki_siakad_preview_v1';

export function loadPreviewDataset(): AcademicDataset {
  try {
    const raw = localStorage.getItem(PREVIEW_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as AcademicDataset;
      if (parsed && parsed.institution && Array.isArray(parsed.students)) {
        return parsed;
      }
    }
  } catch {
    // ignore storage errors
  }
  const initial = createInitialDataset();
  savePreviewDataset(initial);
  return initial;
}

export function savePreviewDataset(dataset: AcademicDataset): void {
  try {
    localStorage.setItem(PREVIEW_STORAGE_KEY, JSON.stringify(dataset));
  } catch {
    // ignore storage quota errors
  }
}

export function resetPreviewDataset(): AcademicDataset {
  const initial = createInitialDataset();
  savePreviewDataset(initial);
  return initial;
}

async function fetchCollection<T>(colName: string): Promise<T[]> {
  try {
    const snap = await getDocs(collection(db, colName));
    return snap.docs.map((d) => d.data() as T);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, colName);
  }
}

export async function ensureUserProfileInFirestore(params: {
  uid: string;
  displayName: string;
  email: string;
}): Promise<UserProfile> {
  const userPath = `users/${params.uid}`;
  try {
    const userRef = doc(db, 'users', params.uid);
    const existingSnap = await getDoc(userRef);
    if (existingSnap.exists()) {
      return existingSnap.data() as UserProfile;
    }

    const isBootstrap = params.email.toLowerCase() === 'yysnthm@gmail.com';
    const profile: UserProfile = {
      uid: params.uid,
      displayName: params.displayName || params.email,
      email: params.email,
      role: isBootstrap ? 'admin' : 'guru',
      active: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    await setDoc(userRef, profile);
    return profile;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, userPath);
  }
}

export async function loadFirestoreDataset(): Promise<AcademicDataset> {
  const seed = createInitialDataset();

  const [
    instList,
    academicYears,
    programs,
    classes,
    curriculumSettings,
    subjects,
    teachers,
    students,
    grades,
    empowerments,
    skills,
    cocurriculars,
    extracurriculars,
    attendance,
    homeroomNotes,
    promotionDecisions,
    reportCards,
  ] = await Promise.all([
    fetchCollection<AcademicDataset['institution']>('institution_settings'),
    fetchCollection<AcademicDataset['academicYears'][number]>('academic_years'),
    fetchCollection<AcademicDataset['programs'][number]>('programs'),
    fetchCollection<AcademicDataset['classes'][number]>('classes'),
    fetchCollection<AcademicDataset['curriculumSettings'][number]>('curriculum_settings'),
    fetchCollection<AcademicDataset['subjects'][number]>('subjects'),
    fetchCollection<AcademicDataset['teachers'][number]>('teachers'),
    fetchCollection<AcademicDataset['students'][number]>('students'),
    fetchCollection<AcademicDataset['grades'][number]>('grades'),
    fetchCollection<AcademicDataset['empowerments'][number]>('empowerment_assessments'),
    fetchCollection<AcademicDataset['skills'][number]>('skills_assessments'),
    fetchCollection<AcademicDataset['cocurriculars'][number]>('cocurricular_activities'),
    fetchCollection<AcademicDataset['extracurriculars'][number]>('extracurricular_assessments'),
    fetchCollection<AcademicDataset['attendance'][number]>('attendance'),
    fetchCollection<AcademicDataset['homeroomNotes'][number]>('homeroom_notes'),
    fetchCollection<AcademicDataset['promotionDecisions'][number]>('promotion_decisions'),
    fetchCollection<AcademicDataset['reportCards'][number]>('report_cards'),
  ]);

  if (instList.length === 0 && programs.length === 0) {
    try {
      await seedFirestoreInitialData(seed);
    } catch {
      // Non-admin user signing in before admin initialized Firestore still receives fallback seed structure
    }
    return seed;
  }

  let users: UserProfile[] = seed.users;
  try {
    const userDocs = await getDocs(collection(db, 'users'));
    if (!userDocs.empty) {
      users = userDocs.docs.map((d) => d.data() as UserProfile);
    }
  } catch {
    // Non-admin roles only read their own user doc per security rules
  }

  let auditLogs: AcademicDataset['auditLogs'] = [];
  try {
    auditLogs = await fetchCollection<AcademicDataset['auditLogs'][number]>('audit_logs');
  } catch {
    // Non-admin/non-principal roles do not list audit_logs per security rules
  }

  return {
    institution: instList[0] ?? seed.institution,
    academicYears: academicYears.length > 0 ? academicYears : seed.academicYears,
    programs: programs.length > 0 ? programs : seed.programs,
    classes: classes.length > 0 ? classes : seed.classes,
    curriculumSettings:
      curriculumSettings.length > 0 ? curriculumSettings : seed.curriculumSettings,
    subjects: subjects.length > 0 ? subjects : seed.subjects,
    teachers: teachers.length > 0 ? teachers : seed.teachers,
    students,
    grades,
    empowerments,
    skills,
    cocurriculars,
    extracurriculars,
    attendance,
    homeroomNotes,
    promotionDecisions,
    reportCards,
    users,
    auditLogs,
    empowermentAspects: seed.empowermentAspects,
  };
}

export async function seedFirestoreInitialData(dataset: AcademicDataset): Promise<void> {
  const batch = writeBatch(db);
  batch.set(doc(db, 'institution_settings', dataset.institution.id), dataset.institution);
  dataset.academicYears.forEach((item) =>
    batch.set(doc(db, 'academic_years', item.id), item)
  );
  dataset.programs.forEach((item) => batch.set(doc(db, 'programs', item.id), item));
  dataset.classes.forEach((item) => batch.set(doc(db, 'classes', item.id), item));
  dataset.curriculumSettings.forEach((item) =>
    batch.set(doc(db, 'curriculum_settings', item.id), item)
  );
  dataset.subjects.forEach((item) => batch.set(doc(db, 'subjects', item.id), item));
  dataset.teachers.forEach((item) => batch.set(doc(db, 'teachers', item.id), item));
  dataset.students.forEach((item) => batch.set(doc(db, 'students', item.id), item));
  dataset.grades.forEach((item) => batch.set(doc(db, 'grades', item.id), item));
  dataset.empowerments.forEach((item) =>
    batch.set(doc(db, 'empowerment_assessments', item.id), item)
  );
  dataset.skills.forEach((item) =>
    batch.set(doc(db, 'skills_assessments', item.id), item)
  );
  dataset.cocurriculars.forEach((item) =>
    batch.set(doc(db, 'cocurricular_activities', item.id), item)
  );
  dataset.extracurriculars.forEach((item) =>
    batch.set(doc(db, 'extracurricular_assessments', item.id), item)
  );
  dataset.attendance.forEach((item) => batch.set(doc(db, 'attendance', item.id), item));
  dataset.homeroomNotes.forEach((item) =>
    batch.set(doc(db, 'homeroom_notes', item.id), item)
  );
  dataset.reportCards.forEach((item) =>
    batch.set(doc(db, 'report_cards', item.id), item)
  );

  try {
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'seed_batch');
  }
}

export async function upsertFirestoreDoc<T extends { id?: string; uid?: string }>(
  collectionName: string,
  record: T
): Promise<void> {
  const docId = record.id ?? record.uid;
  if (!docId) {
    throw new Error(`Missing document identifier (id/uid) for ${collectionName}`);
  }
  try {
    await setDoc(doc(db, collectionName, docId), record);
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `${collectionName}/${docId}`);
  }
}

export async function deleteFirestoreDoc(
  collectionName: string,
  id: string
): Promise<void> {
  try {
    await deleteDoc(doc(db, collectionName, id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `${collectionName}/${id}`);
  }
}
