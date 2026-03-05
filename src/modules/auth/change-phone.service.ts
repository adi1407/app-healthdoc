import { BadRequestError, UnauthorizedError } from '../../errors/http-errors';
import { signToken } from '../../utils/jwt';
import { presignAvatarUrl } from '../../services/s3.service';
import * as otpService from './otp.service';
import * as authRepository from './auth.repository';
import { AuthResponse } from './auth.types';

const phoneRegex = /^\+[1-9]\d{1,14}$/;
const STATE_TTL_MS = 10 * 60 * 1000; // 10 minutes

function validatePhoneFormat(phone: string): boolean {
  return phoneRegex.test(phone);
}

function toE164(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (digits.length === 10) return '+91' + digits;
  if (digits.length === 12 && digits.startsWith('91')) return '+' + digits;
  return phone.trim() || phone;
}

interface ChangePhoneState {
  currentVerified: boolean;
  newPhone?: string;
  newVerified: boolean;
  expiresAt: number;
}

const stateStore = new Map<string, ChangePhoneState>();

function getState(userId: string): ChangePhoneState | null {
  const s = stateStore.get(userId);
  if (!s || Date.now() > s.expiresAt) {
    stateStore.delete(userId);
    return null;
  }
  return s;
}

function setState(userId: string, updates: Partial<ChangePhoneState>): void {
  const existing = stateStore.get(userId);
  const next: ChangePhoneState = {
    currentVerified: existing?.currentVerified ?? false,
    newPhone: existing?.newPhone,
    newVerified: existing?.newVerified ?? false,
    expiresAt: Date.now() + STATE_TTL_MS,
    ...updates,
  };
  stateStore.set(userId, next);
}

function clearState(userId: string): void {
  stateStore.delete(userId);
}

export async function sendCurrentOtp(userId: string, currentPhone: string): Promise<void> {
  if (!validatePhoneFormat(currentPhone)) {
    throw new BadRequestError('Invalid phone format');
  }
  const normalized = toE164(currentPhone);
  await otpService.sendOtp(normalized);
  setState(userId, {});
}

export async function verifyCurrentOtp(
  userId: string,
  currentPhone: string,
  otp: string
): Promise<void> {
  const normalized = toE164(currentPhone);
  const valid = await otpService.verifyOtp(normalized, otp);
  if (!valid) {
    throw new UnauthorizedError('Invalid or expired OTP');
  }
  setState(userId, { currentVerified: true });
}

export async function requestNewPhoneOtp(
  userId: string,
  currentPhone: string,
  newPhone: string
): Promise<void> {
  const state = getState(userId);
  if (!state?.currentVerified) {
    throw new UnauthorizedError('Verify your current phone first');
  }

  const normalizedNew = toE164(newPhone);
  if (!validatePhoneFormat(normalizedNew)) {
    throw new BadRequestError('Invalid phone format. Use 10 digits (e.g. 9876543210)');
  }

  const normalizedCurrent = toE164(currentPhone);
  if (normalizedNew === normalizedCurrent) {
    throw new BadRequestError('New phone must be different from current');
  }

  const existing = await authRepository.findUserByPhone(normalizedNew);
  if (existing && existing.id !== userId) {
    throw new BadRequestError('Phone already registered');
  }

  await otpService.sendOtp(normalizedNew);
  setState(userId, { newPhone: normalizedNew });
}

export async function verifyNewOtpAndConfirm(userId: string, otp: string): Promise<AuthResponse> {
  const state = getState(userId);
  if (!state?.currentVerified || !state?.newPhone) {
    throw new UnauthorizedError('Complete previous steps first');
  }

  const valid = await otpService.verifyOtp(state.newPhone, otp);
  if (!valid) {
    throw new UnauthorizedError('Invalid or expired OTP');
  }

  setState(userId, { newVerified: true });

  const existing = await authRepository.findUserByPhone(state.newPhone);
  if (existing && existing.id !== userId) {
    clearState(userId);
    throw new BadRequestError('Phone already registered');
  }

  try {
    const user = await authRepository.updatePhone(userId, state.newPhone);
    clearState(userId);

    const token = signToken({
      userId: user.id,
      phone: user.phone,
    });

    return {
      token,
      user: {
        id: user.id,
        phone: user.phone,
        name: user.name ?? undefined,
        email: user.email ?? undefined,
        avatarUrl: presignAvatarUrl(user.avatar_url) ?? undefined,
        gender: user.gender ?? undefined,
        address: user.address ?? undefined,
      },
    };
  } catch (e) {
    clearState(userId);
    if (e instanceof Error && e.message === 'Phone already registered') {
      throw new BadRequestError('Phone already registered');
    }
    throw e;
  }
}
