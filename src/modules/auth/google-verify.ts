import { OAuth2Client } from 'google-auth-library';
import { env } from '../../config/env';
import { UnauthorizedError } from '../../errors/http-errors';

export interface GoogleTokenPayload {
  sub: string;
  email?: string;
  email_verified?: boolean;
  name?: string;
  given_name?: string;
  family_name?: string;
  picture?: string;
  locale?: string;
  gender?: string;
}

let client: OAuth2Client | null = null;

function getClient(): OAuth2Client {
  if (!env.GOOGLE_CLIENT_ID) {
    throw new UnauthorizedError('Google Sign-In is not configured');
  }
  if (!client) {
    client = new OAuth2Client(env.GOOGLE_CLIENT_ID);
  }
  return client;
}

/**
 * Verifies a Google ID token and returns the payload.
 * Validates signature, audience, issuer and expiry.
 */
export async function verifyGoogleIdToken(idToken: string): Promise<GoogleTokenPayload> {
  if (!idToken || typeof idToken !== 'string') {
    throw new UnauthorizedError('Invalid Google ID token');
  }
  try {
    const oauth2Client = getClient();
    const ticket = await oauth2Client.verifyIdToken({
      idToken: idToken.trim(),
      audience: env.GOOGLE_CLIENT_ID,
    });
    const payload = ticket.getPayload();
    if (!payload || !payload.sub) {
      throw new UnauthorizedError('Invalid Google token payload');
    }
    return {
      sub: payload.sub,
      email: payload.email ?? undefined,
      email_verified: payload.email_verified ?? undefined,
      name: payload.name ?? undefined,
      given_name: payload.given_name ?? undefined,
      family_name: payload.family_name ?? undefined,
      picture: payload.picture ?? undefined,
      locale: payload.locale ?? undefined,
      gender: (payload as { gender?: string }).gender ?? undefined,
    };
  } catch (err) {
    if (err instanceof UnauthorizedError) throw err;
    const message = err instanceof Error ? err.message : 'Google token verification failed';
    throw new UnauthorizedError(message);
  }
}
