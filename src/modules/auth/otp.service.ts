import { env, isDevelopment } from '../../config/env';

const BASE_URL = (env.MESSAGE_CENTRAL_BASE_URL || '').replace(/\/$/, '');
const CUSTOMER_ID = env.MESSAGE_CENTRAL_CUSTOMER_ID || '';
const KEY = env.MESSAGE_CENTRAL_KEY || '';

const VERIFICATION_TTL_MS = 10 * 60 * 1000; // 1.0 minutes

const useMessageCentral = Boolean(BASE_URL && CUSTOMER_ID && KEY);

/** Message Central accepts the API key (JWT) directly as authToken – no token endpoint. */
function getAuthToken(): string {
  if (!KEY) throw new Error('MESSAGE_CENTRAL_KEY is required for Message Central');
  return KEY;
}

interface VerificationEntry {
  verificationId: string;
  expiresAt: number;
  otp?: string; // only in dev fallback
}

const verificationStore = new Map<string, VerificationEntry>();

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

/**
 * Sends OTP via Message Central VerifyNow, or in-memory OTP in dev when MC is not configured.
 */
export async function sendOtp(phone: string): Promise<void> {
  const storeKey = canonicalPhone(phone);
  if (isDevelopment && !useMessageCentral) {
    const otp = generateOtp();
    verificationStore.set(storeKey, {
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

  verificationStore.set(storeKey, {
    verificationId,
    expiresAt: Date.now() + VERIFICATION_TTL_MS,
  });
}

/**
 * Verifies OTP via Message Central or dev in-memory store.
 */
export async function verifyOtp(phone: string, code: string): Promise<boolean> {
  const storeKey = canonicalPhone(phone);
  const entry = verificationStore.get(storeKey);
  if (!entry) {
    if (isDevelopment) console.log(`[Verify] No store entry for phone=${phone} (key=${storeKey})`);
    return false;
  }
  if (Date.now() > entry.expiresAt) {
    verificationStore.delete(storeKey);
    return false;
  }

  if (entry.verificationId === 'dev' && entry.otp) {
    const match = entry.otp === code.trim();
    verificationStore.delete(storeKey);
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

  if (success) verificationStore.delete(storeKey);
  return success;
}
