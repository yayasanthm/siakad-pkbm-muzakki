import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  firebaseLogout,
  formatFirebaseAuthError,
  getGoogleAccessToken,
  initFirebaseAuth,
  signInWithGoogleWorkspace,
} from '../lib/firebase';
import { createInitialDataset } from '../data/seedData';
import {
  deleteFirestoreDoc,
  ensureUserProfileInFirestore,
  loadFirestoreDataset,
  loadPreviewDataset,
  resetPreviewDataset,
  savePreviewDataset,
  upsertFirestoreDoc,
} from '../services/firestoreSync';
import type { AcademicDataset, AuditLog, UserProfile, UserRole } from '../types/academic';

export type MenuId =
  | 'dashboard'
  | 'students'
  | 'teachers'
  | 'classes'
  | 'curriculum'
  | 'subjects'
  | 'learning_outcomes'
  | 'grades'
  | 'empowerment'
  | 'skills'
  | 'attendance'
  | 'cocurricular'
  | 'extracurricular'
  | 'homeroom_notes'
  | 'promotion'
  | 'print_report'
  | 'report_archive'
  | 'academic_years'
  | 'institution_settings'
  | 'user_management'
  | 'google_integration'
  | 'app_settings';

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  message: string;
}

interface AcademicContextValue {
  dataset: AcademicDataset;
  activeMenu: MenuId;
  setActiveMenu: (menu: MenuId) => void;
  selectedAcademicYearId: string;
  setSelectedAcademicYearId: (id: string) => void;
  authMode: 'unauthenticated' | 'firebase' | 'preview';
  currentUser: UserProfile | null;
  googleAccessToken: string | null;
  isLoading: boolean;
  authError: string | null;
  clearAuthError: () => void;
  toasts: ToastMessage[];
  notify: (type: ToastMessage['type'], message: string) => void;
  dismissToast: (id: string) => void;
  loginWithGoogle: () => Promise<void>;
  connectGoogleWorkspace: () => Promise<boolean>;
  enterPreviewMode: (role?: UserRole) => void;
  switchPreviewRole: (role: UserRole) => void;
  logout: () => Promise<void>;
  updateDataset: (
    updater: (prev: AcademicDataset) => AcademicDataset,
    audit?: { action: string; entityType: string; entityId: string; detail: string }
  ) => void;
  persistRecord: <T extends { id?: string; uid?: string }>(
    collectionName: string,
    record: T
  ) => Promise<void>;
  removeRecord: (collectionName: string, id: string) => Promise<void>;
  resetAllPreviewData: () => void;
}

const AcademicContext = createContext<AcademicContextValue | null>(null);

export const AcademicProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [dataset, setDataset] = useState<AcademicDataset>(() => createInitialDataset());
  const [activeMenu, setActiveMenu] = useState<MenuId>('dashboard');
  const [selectedAcademicYearId, setSelectedAcademicYearId] = useState<string>('ay-2026-ganjil');
  const [authMode, setAuthMode] = useState<'unauthenticated' | 'firebase' | 'preview'>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('autostart') === '1') {
        return 'preview';
      }
    }
    return 'unauthenticated';
  });
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('autostart') === '1') {
        return {
          uid: 'preview-admin',
          displayName: 'Admin PKBM Muzakki (Pratinjau)',
          email: 'admin@pkbmmuzakki.sch.id',
          role: 'admin',
          active: true,
        };
      }
    }
    return null;
  });
  const [googleAccessToken, setGoogleAccessToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const activeAuthSyncUidRef = useRef<string | null>(null);

  const clearAuthError = useCallback(() => setAuthError(null), []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const notify = useCallback(
    (type: ToastMessage['type'], message: string) => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev, { id, type, message }]);
      setTimeout(() => dismissToast(id), 4500);
    },
    [dismissToast]
  );

  // Load preview dataset if ?autostart=1
  useEffect(() => {
    if (authMode === 'preview') {
      const loaded = loadPreviewDataset();
      setDataset(loaded);
      const activeAy = loaded.academicYears.find((y) => y.status === 'aktif') ?? loaded.academicYears[0];
      if (activeAy) setSelectedAcademicYearId(activeAy.id);
    }
  }, [authMode]);

  const hydrateAuthenticatedUser = useCallback(
    async (fbUser: User, token: string | null) => {
      const effectiveToken = token ?? getGoogleAccessToken();
      if (effectiveToken) {
        setGoogleAccessToken(effectiveToken);
      }
      if (activeAuthSyncUidRef.current === fbUser.uid) {
        return;
      }
      activeAuthSyncUidRef.current = fbUser.uid;
      setIsLoading(true);
      setAuthError(null);
      try {
        const profile = await ensureUserProfileInFirestore({
          uid: fbUser.uid,
          displayName: fbUser.displayName || fbUser.email || 'Pengguna Google',
          email: fbUser.email || '',
        });
        const liveDataset = await loadFirestoreDataset();
        setDataset(liveDataset);
        setCurrentUser(profile);
        if (effectiveToken) {
          setGoogleAccessToken(effectiveToken);
        }
        setAuthMode('firebase');
        const activeAy =
          liveDataset.academicYears.find((y) => y.status === 'aktif') ??
          liveDataset.academicYears[0];
        if (activeAy) setSelectedAcademicYearId(activeAy.id);
      } catch (err) {
        console.error(err);
        const msg =
          err instanceof Error
            ? `Autentikasi Google berhasil, namun akses database gagal: ${err.message}`
            : 'Gagal memuat data pengguna dari Firestore.';
        setAuthError(msg);
        notify('error', msg);
      } finally {
        activeAuthSyncUidRef.current = null;
        setIsLoading(false);
      }
    },
    [notify]
  );

  // Listen to Firebase Auth state
  useEffect(() => {
    const unsub = initFirebaseAuth(
      (fbUser: User, token: string | null) => {
        void hydrateAuthenticatedUser(fbUser, token);
      },
      () => {
        setGoogleAccessToken(null);
      }
    );
    return () => unsub();
  }, [hydrateAuthenticatedUser]);

  const loginWithGoogle = useCallback(async () => {
    setIsLoading(true);
    setAuthError(null);
    try {
      const { user, accessToken } = await signInWithGoogleWorkspace(false);
      await hydrateAuthenticatedUser(user, accessToken);
      notify('success', `Selamat datang, ${user.displayName || user.email}.`);
    } catch (err) {
      const msg = formatFirebaseAuthError(err);
      setAuthError(msg);
      notify('error', msg);
    } finally {
      setIsLoading(false);
    }
  }, [hydrateAuthenticatedUser, notify]);

  const connectGoogleWorkspace = useCallback(async (): Promise<boolean> => {
    setIsLoading(true);
    setAuthError(null);
    try {
      const { user, accessToken } = await signInWithGoogleWorkspace(true);
      if (!accessToken) {
        const missingMsg =
          'Token akses Google Drive & Sheets tidak diberikan. Pastikan Anda mencentang izin Google Drive dan Google Sheets pada jendela persetujuan Google.';
        setAuthError(missingMsg);
        notify('error', missingMsg);
        return false;
      }
      setGoogleAccessToken(accessToken);
      if (authMode === 'unauthenticated') {
        await hydrateAuthenticatedUser(user, accessToken);
      }
      notify('success', `Akun Google (${user.email || user.displayName}) terhubung ke Drive & Sheets.`);
      return true;
    } catch (err) {
      const msg = formatFirebaseAuthError(err);
      setAuthError(msg);
      notify('error', msg);
      return false;
    } finally {
      setIsLoading(false);
    }
  }, [authMode, hydrateAuthenticatedUser, notify]);

  const enterPreviewMode = useCallback(
    (role: UserRole = 'admin') => {
      const loaded = loadPreviewDataset();
      setDataset(loaded);
      const roleLabels: Record<UserRole, string> = {
        admin: 'Admin PKBM Muzakki (Pratinjau)',
        kepala_pkbm: 'Kholidah, S.Pd. (Kepala PKBM)',
        wali_kelas: 'Muhammad Rahman, S.Pd. (Wali Kelas)',
        guru: 'Fajar Hidayat, S.Kom. (Guru Mapel)',
      };
      setCurrentUser({
        uid: `preview-${role}`,
        displayName: roleLabels[role],
        email: `${role}@pkbmmuzakki.sch.id`,
        role,
        assignedClassIds: role === 'wali_kelas' ? ['cls-7', 'cls-8'] : undefined,
        active: true,
      });
      setAuthMode('preview');
      const activeAy =
        loaded.academicYears.find((y) => y.status === 'aktif') ?? loaded.academicYears[0];
      if (activeAy) setSelectedAcademicYearId(activeAy.id);
      notify('info', 'Masuk menggunakan Mode Pratinjau Lokal PKBM Muzakki Kotabaru.');
    },
    [notify]
  );

  const switchPreviewRole = useCallback(
    (role: UserRole) => {
      const roleLabels: Record<UserRole, string> = {
        admin: 'Admin PKBM Muzakki (Pratinjau)',
        kepala_pkbm: 'Kholidah, S.Pd. (Kepala PKBM)',
        wali_kelas: 'Muhammad Rahman, S.Pd. (Wali Kelas)',
        guru: 'Fajar Hidayat, S.Kom. (Guru Mapel)',
      };
      setCurrentUser((prev) =>
        prev
          ? {
              ...prev,
              role,
              displayName: roleLabels[role],
              assignedClassIds: role === 'wali_kelas' ? ['cls-7', 'cls-8'] : undefined,
            }
          : null
      );
      notify('info', `Simulasi hak akses dialihkan ke peran: ${role.replace('_', ' ').toUpperCase()}.`);
    },
    [notify]
  );

  const logout = useCallback(async () => {
    if (authMode === 'firebase') {
      await firebaseLogout();
    }
    setCurrentUser(null);
    setGoogleAccessToken(null);
    setAuthMode('unauthenticated');
    setActiveMenu('dashboard');
  }, [authMode]);

  const updateDataset = useCallback(
    (
      updater: (prev: AcademicDataset) => AcademicDataset,
      audit?: { action: string; entityType: string; entityId: string; detail: string }
    ) => {
      setDataset((prev) => {
        let next = updater(prev);
        if (audit) {
          const logEntry: AuditLog = {
            id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            actorUid: currentUser?.uid ?? 'system',
            actorName: currentUser?.displayName ?? 'Sistem',
            action: audit.action,
            entityType: audit.entityType,
            entityId: audit.entityId,
            detail: audit.detail,
            createdAt: new Date().toISOString(),
          };
          next = {
            ...next,
            auditLogs: [logEntry, ...next.auditLogs].slice(0, 200),
          };
          if (authMode === 'firebase') {
            void upsertFirestoreDoc('audit_logs', logEntry).catch(() => {});
          }
        }
        if (authMode === 'preview') {
          savePreviewDataset(next);
        }
        return next;
      });
    },
    [authMode, currentUser]
  );

  const persistRecord = useCallback(
    async <T extends { id?: string; uid?: string }>(collectionName: string, record: T) => {
      if (authMode === 'firebase') {
        await upsertFirestoreDoc(collectionName, record);
      }
    },
    [authMode]
  );

  const removeRecord = useCallback(
    async (collectionName: string, id: string) => {
      if (authMode === 'firebase') {
        await deleteFirestoreDoc(collectionName, id);
      }
    },
    [authMode]
  );

  const resetAllPreviewData = useCallback(() => {
    const fresh = resetPreviewDataset();
    setDataset(fresh);
    notify('success', 'Data pratinjau berhasil diatur ulang ke data awal PKBM Muzakki Kotabaru.');
  }, [notify]);

  return (
    <AcademicContext.Provider
      value={{
        dataset,
        activeMenu,
        setActiveMenu,
        selectedAcademicYearId,
        setSelectedAcademicYearId,
        authMode,
        currentUser,
        googleAccessToken,
        isLoading,
        authError,
        clearAuthError,
        toasts,
        notify,
        dismissToast,
        loginWithGoogle,
        connectGoogleWorkspace,
        enterPreviewMode,
        switchPreviewRole,
        logout,
        updateDataset,
        persistRecord,
        removeRecord,
        resetAllPreviewData,
      }}
    >
      {children}
    </AcademicContext.Provider>
  );
};

export function useAcademic() {
  const ctx = useContext(AcademicContext);
  if (!ctx) throw new Error('useAcademic must be used inside AcademicProvider');
  return ctx;
}
