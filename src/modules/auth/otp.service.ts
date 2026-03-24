import { pool } from '../../config/database';
import { env, isDevelopment } from '../../config/env';

const BASE_URL = (env.MESSAGE_CENTRAL_BASE_URL || '').replace(/\/$/, '');
const CUSTOMER_ID = env.MESSAGE_CENTRAL_CUSTOMER_ID || '';
const KEY = env.MESSAGE_CENTRAL_KEY || '';

const VERIFICATION_TTL_MS = 10 * 60 * 1000; // 10 minutes

const useMessageCentral = Boolean(BASE_URL && CUSTOMER_ID && KEY);

/** Message Central accepts the API key (JWT) directly as authToken – no token endpoint. */
function getAuthToken(): string {
  if (!KEY) throw new Error('MESSAGE_CENTRAL_KEY is required for Message Central');
  return KEY;
}

interface VerificationEntry {
  verificationId: string;
  expiresAt: number;
  otp?: string;
}

function generateOtp(): string {
  return Math.floor(1000 + Math.random() * 9000).toString();
}

/** Send OTP API response shape */
interface SendOtpResponse {
  verificationId?: string;
  data?: { verificationId?: string };
}

/** Canonical E.164 key for store lookup (e.g. +918810501276). */
function canonicalPhone(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (digits.length === 10) return '+91' + digits;
  if (digits.length === 12 && digits.startsWith('91')) return '+' + digits;
  return phone.trim() || phone;
}

function toIndianMobile(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (digits.length === 10) return digits;
  if (digits.length === 12 && digits.startsWith('91')) return digits.slice(2);
  return digits.slice(-10);
}

async function savePending(storeKey: string, entry: VerificationEntry): Promise<void> {
  const expiresAt = new Date(entry.expiresAt);
  try {
    await pool.query(
      `INSERT INTO otp_pending (phone_key, verification_id, dev_otp, expires_at)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (phone_key) DO UPDATE SET
         verification_id = EXCLUDED.verification_id,
         dev_otp = EXCLUDED.dev_otp,
         expires_at = EXCLUDED.expires_at`,
      [storeKey, entry.verificationId, entry.otp ?? null, expiresAt]
    );
  } catch (err) {
    const code = err && typeof err === 'object' && 'code' in err ? String((err as { code: string }).code) : '';
    if (code === '42P01') {
      throw new Error(
        'otp_pending table missing. Run: npm run migrate (from backend folder). See migrations/008_otp_pending.sql'
      );
    }
    throw err;
  }
}

async function loadPending(storeKey: string): Promise<VerificationEntry | null> {
  const result = await pool.query<{
    verification_id: string;
    dev_otp: string | null;
    expires_at: Date;
  }>(
    `SELECT verification_id, dev_otp, expires_at FROM otp_pending WHERE phone_key = $1`,
    [storeKey]
  );
  if (result.rows.length === 0) return null;
  const row = result.rows[0];
  const expiresAt = new Date(row.expires_at).getTime();
  if (Date.now() > expiresAt) {
    await pool.query(`DELETE FROM otp_pending WHERE phone_key = $1`, [storeKey]);
    return null;
  }
  return {
    verificationId: row.verification_id,
    expiresAt,
    otp: row.dev_otp ?? undefined,
  };
}

async function deletePending(storeKey: string): Promise<void> {
  await pool.query(`DELETE FROM otp_pending WHERE phone_key = $1`, [storeKey]);
}

/**
 * Sends OTP via Message Central VerifyNow, or dev OTP when MC is not configured.
 * Pending state is stored in PostgreSQL (survives ts-node-dev restarts).
 */
export async function sendOtp(phone: string): Promise<void> {
  const storeKey = canonicalPhone(phone);
  if (isDevelopment && !useMessageCentral) {
    const otp = generateOtp();
    await savePending(storeKey, {
      verificationId: 'dev',
      expiresAt: Date.now() + VERIFICATION_TTL_MS,
      otp,
    });
    console.log(`[DEV] OTP for ${storeKey}: ${otp}`);
    return;
  }

  const token = getAuthToken();
  const mobileNumber = toIndianMobile(phone);

  const sendUrl = new URL(`${BASE_URL}/verification/v3/send`);
  sendUrl.searchParams.set('countryCode', '91');
  sendUrl.searchParams.set('customerId', CUSTOMER_ID);
  sendUrl.searchParams.set('flowType', 'SMS');
  sendUrl.searchParams.set('mobileNumber', mobileNumber);

  if (isDevelopment) {
    console.log(`[Message Central] Sending OTP to +91${mobileNumber} (customerId=${CUSTOMER_ID})`);
  }
  const response = await fetch(sendUrl.toString(), {
    method: 'POST',
    headers: { authToken: token },
  });

  const bodyText = await response.text();
  if (!response.ok) {
    const hint = response.status === 401 ? ' Check MESSAGE_CENTRAL_KEY (JWT) and MESSAGE_CENTRAL_CUSTOMER_ID.' : '';
    throw new Error(`Message Central send OTP failed: ${response.status} – ${bodyText || response.statusText}${hint}`);
  }

  let data: SendOtpResponse;
  try {
    data = JSON.parse(bodyText) as SendOtpResponse;
  } catch {
    throw new Error('Message Central send OTP response was not JSON');
  }

  const verificationId = data.verificationId ?? data.data?.verificationId ?? null;
  if (!verificationId) {
    throw new Error('Message Central send OTP response missing verificationId');
  }

  await savePending(storeKey, {
    verificationId,
    expiresAt: Date.now() + VERIFICATION_TTL_MS,
  });
}

/**
 * Verifies OTP via Message Central or dev store (PostgreSQL).
 */
export async function verifyOtp(phone: string, code: string): Promise<boolean> {
  const storeKey = canonicalPhone(phone);
  const entry = await loadPending(storeKey);
  if (!entry) {
    if (isDevelopment) console.log(`[Verify] No store entry for phone=${phone} (key=${storeKey})`);
    return false;
  }

  if (entry.verificationId === 'dev' && entry.otp) {
    const match = entry.otp === code.trim();
    if (match) await deletePending(storeKey);
    return match;
  }

  const token = getAuthToken();
  const mobileNumber = toIndianMobile(phone);
  const validateUrl = new URL(`${BASE_URL}/verification/v3/validateOtp`);
  validateUrl.searchParams.set('countryCode', '91');
  validateUrl.searchParams.set('mobileNumber', mobileNumber);
  validateUrl.searchParams.set('verificationId', entry.verificationId);
  validateUrl.searchParams.set('customerId', CUSTOMER_ID);
  validateUrl.searchParams.set('code', code.trim());

  if (isDevelopment) console.log(`[Message Central] validateOtp +91${mobileNumber} verificationId=${entry.verificationId?.slice(0, 8)}...`);
  const response = await fetch(validateUrl.toString(), {
    method: 'GET',
    headers: { authToken: token },
  });

  const bodyText = await response.text();

  if (!response.ok) {
    if (isDevelopment) console.log(`[Message Central] validateOtp failed: ${response.status} – ${bodyText}`);
    return false;
  }

  if (isDevelopment) console.log(`[Message Central] validateOtp 200 body:`, bodyText);

  let data: {
    responseCode?: number | string;
    message?: string;
    data?: { verificationStatus?: string };
  } = {};
  try {
    data = JSON.parse(bodyText) as typeof data;
  } catch {
    if (isDevelopment) console.log(`[Message Central] validateOtp 200 but body not JSON:`, bodyText);
    return false;
  }
  const responseCode = Number(data.responseCode);
  const msg = (data.message ?? '').toUpperCase();
  const verificationStatus = (data.data?.verificationStatus ?? '').toUpperCase();
  const success =
    responseCode === 200 &&
    (msg === 'SUCCESS' || verificationStatus === 'VERIFICATION_COMPLETED');

  if (success) await deletePending(storeKey);
  return success;
}
