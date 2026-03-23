import * as admin from 'firebase-admin';
import { env } from '../../config/env';
import { UnauthorizedError } from '../../errors/http-errors';

export interface FirebaseTokenPayload {
  uid: string;
  email?: string;
  name?: string;
  picture?: string;
}

let initialized = false;

function ensureInitialized(): void {
  if (initialized) return;
  if (!env.FIREBASE_PROJECT_ID || !env.FIREBASE_CLIENT_EMAIL || !env.FIREBASE_PRIVATE_KEY) {
    throw new UnauthorizedError('Firebase Auth is not configured');
  }
  const privateKey = env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, '\n');
  admin.initializeApp({
    credential: admin.credential.cert({
      projectId: env.FIREBASE_PROJECT_ID,
      clientEmail: env.FIREBASE_CLIENT_EMAIL,
      privateKey,
    }),
  });
  initialized = true;
}

/**
 * Verifies a Firebase ID token and returns the decoded payload (uid and provider data).
 */
export async function verifyFirebaseIdToken(idToken: string): Promise<FirebaseTokenPayload> {
  if (!idToken || typeof idToken !== 'string') {
    throw new UnauthorizedError('Invalid Firebase ID token');
  }
  try {
    ensureInitialized();
    const decoded = await admin.auth().verifyIdToken(idToken.trim());
    const name = decoded.name ?? (decoded as { displayName?: string }).displayName;
    const picture = decoded.picture ?? (decoded as { photoURL?: string }).photoURL;
    return {
      uid: decoded.uid,
      email: decoded.email ?? undefined,
      name: name ?? undefined,
      picture: picture ?? undefined,
    };
  } catch (err) {
    if (err instanceof UnauthorizedError) throw err;
    const message = err instanceof Error ? err.message : 'Firebase token verification failed';
    throw new UnauthorizedError(message);
  }
}
