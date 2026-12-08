import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import { doc, getDocFromServer, getFirestore } from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
const databaseId = (firebaseConfig as { firestoreDatabaseId?: string }).firestoreDatabaseId;
export const db = databaseId ? getFirestore(app, databaseId) : getFirestore(app);

function createWorkspaceProvider(forceConsent = false): GoogleAuthProvider {
  const p = new GoogleAuthProvider();
  p.addScope('https://www.googleapis.com/auth/drive.file');
  p.addScope('https://www.googleapis.com/auth/drive.metadata.readonly');
  p.addScope('https://www.googleapis.com/auth/spreadsheets');
  p.setCustomParameters({
    prompt: forceConsent ? 'consent select_account' : 'select_account',
    include_granted_scopes: 'true',
  });
  return p;
}

const provider = createWorkspaceProvider(false);

// Store Google OAuth access token strictly in memory (never localStorage/sessionStorage)
let isSigningIn = false;
let cachedGoogleAccessToken: string | null = null;

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((p) => ({
          providerId: p.providerId,
          email: p.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error:', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Firestore offline: periksa konfigurasi Firebase.');
    }
  }
}

void testConnection();

export function initFirebaseAuth(
  onAuthenticated: (user: User, accessToken: string | null) => void,
  onSignedOut: () => void
) {
  return onAuthStateChanged(auth, (user) => {
    if (isSigningIn) {
      return;
    }
    if (user) {
      onAuthenticated(user, cachedGoogleAccessToken);
    } else {
      cachedGoogleAccessToken = null;
      onSignedOut();
    }
  });
}

export async function signInWithGoogleWorkspace(forceConsent = false): Promise<{
  user: User;
  accessToken: string | null;
}> {
  try {
    isSigningIn = true;
    const activeProvider = forceConsent ? createWorkspaceProvider(true) : provider;
    const result = await signInWithPopup(auth, activeProvider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    cachedGoogleAccessToken = credential?.accessToken ?? null;
    return {
      user: result.user,
      accessToken: cachedGoogleAccessToken,
    };
  } finally {
    isSigningIn = false;
  }
}

export function getGoogleAccessToken(): string | null {
  return cachedGoogleAccessToken;
}

export async function firebaseLogout(): Promise<void> {
  cachedGoogleAccessToken = null;
  await signOut(auth);
}

export function formatFirebaseAuthError(err: unknown): string {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: string }).code ?? '')
      : '';
  const rawMessage = err instanceof Error ? err.message : String(err);
  const host = typeof window !== 'undefined' ? window.location.hostname : '';

  if (code === 'auth/unauthorized-domain' || rawMessage.includes('auth/unauthorized-domain')) {
    return `Domain "${host}" belum terdaftar di Firebase Authentication. Tambahkan "${host}" di Firebase Console → Authentication → Settings → Authorized domains.`;
  }
  if (code === 'auth/popup-blocked' || rawMessage.includes('auth/popup-blocked')) {
    return 'Pop-up login Google diblokir oleh browser. Izinkan pop-up untuk situs ini lalu coba lagi.';
  }
  if (
    code === 'auth/popup-closed-by-user' ||
    code === 'auth/cancelled-popup-request'
  ) {
    return 'Jendela masuk Google ditutup sebelum proses login selesai.';
  }
  if (code === 'auth/operation-not-allowed') {
    return 'Login Google belum diaktifkan di Firebase Console → Authentication → Sign-in method.';
  }
  if (code === 'auth/network-request-failed') {
    return 'Gagal terhubung ke server autentikasi Google. Periksa koneksi internet Anda.';
  }
  return rawMessage || 'Autentikasi Google gagal. Silakan coba lagi.';
}
