import { BadRequestError, UnauthorizedError } from '../../errors/http-errors';
import { signToken } from '../../utils/jwt';
import { presignAvatarUrl } from '../../services/s3.service';
import * as otpService from './otp.service';
import * as authRepository from './auth.repository';
import { verifyFirebaseIdToken } from './firebase-verify';
import { AuthResponse } from './auth.types';

const phoneRegex = /^\+[1-9]\d{1,14}$/;

function validatePhoneFormat(phone: string): boolean {
  return phoneRegex.test(phone);
}

/** Normalize to E.164 for consistent DB lookup/create (e.g. +918810501276). */
function toE164(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (digits.length === 10) return '+91' + digits;
  if (digits.length === 12 && digits.startsWith('91')) return '+' + digits;
  return phone.trim() || phone;
}

async function requestOtp(phone: string): Promise<void> {
  if (!validatePhoneFormat(phone)) {
    throw new BadRequestError('Invalid phone format. Use E.164 (e.g. +919999999999)');
  }
  await otpService.sendOtp(phone);
}

async function verifyOtp(phone: string, otp: string): Promise<AuthResponse> {
  const valid = await otpService.verifyOtp(phone, otp);
  if (!valid) {
    throw new UnauthorizedError('Invalid or expired OTP');
  }

  const normalizedPhone = toE164(phone);
  let user = await authRepository.findUserByPhone(normalizedPhone);
  if (!user) {
    user = await authRepository.createUser(normalizedPhone);
  }

  const token = signToken({
    userId: user.id,
    phone: user.phone ?? '',
  });

  return {
    token,
    user: {
      id: user.id,
      phone: user.phone ?? '',
      name: user.name ?? undefined,
      email: user.email ?? undefined,
      avatarUrl: avatarUrlForResponse(user.avatar_url),
      gender: user.gender ?? undefined,
      address: user.address ?? undefined,
    },
  };
}

function avatarUrlForResponse(avatarUrl: string | null | undefined): string | undefined {
  const presigned = presignAvatarUrl(avatarUrl);
  if (presigned) return presigned;
  if (avatarUrl && avatarUrl.startsWith('http')) return avatarUrl;
  return undefined;
}

async function verifyGoogleToken(idToken: string): Promise<AuthResponse> {
  const payload = await verifyFirebaseIdToken(idToken);
  let user = await authRepository.findUserByFirebaseUid(payload.uid);
  if (!user) {
    user = await authRepository.createUserFromFirebase(payload);
  } else {
    await authRepository.updateUserProfile(user.id, {
      name: payload.name ?? user.name ?? undefined,
      email: payload.email ?? user.email ?? undefined,
      avatar_url: payload.picture ?? user.avatar_url ?? undefined,
    });
    user = (await authRepository.findUserById(user.id)) ?? user;
  }
  const token = signToken({
    userId: user.id,
    phone: user.phone ?? '',
  });
  return {
    token,
    user: {
      id: user.id,
      phone: user.phone ?? '',
      name: user.name ?? undefined,
      email: user.email ?? undefined,
      avatarUrl: avatarUrlForResponse(user.avatar_url),
      gender: user.gender ?? undefined,
      address: user.address ?? undefined,
    },
  };
}

async function addPhone(userId: string, phone: string, otp: string): Promise<AuthResponse> {
  const existing = await authRepository.findUserById(userId);
  if (!existing) throw new UnauthorizedError('User not found');
  if (existing.phone) {
    throw new BadRequestError('Phone already set. Use change-phone to update.');
  }
  const valid = await otpService.verifyOtp(phone, otp);
  if (!valid) {
    throw new UnauthorizedError('Invalid or expired OTP');
  }
  const normalizedPhone = toE164(phone);
  const user = await authRepository.updatePhone(userId, normalizedPhone);
  const token = signToken({
    userId: user.id,
    phone: user.phone ?? '',
  });
  return {
    token,
    user: {
      id: user.id,
      phone: user.phone ?? '',
      name: user.name ?? undefined,
      email: user.email ?? undefined,
      avatarUrl: avatarUrlForResponse(user.avatar_url),
      gender: user.gender ?? undefined,
      address: user.address ?? undefined,
    },
  };
}

export const authService = { requestOtp, verifyOtp, verifyGoogleToken, addPhone };
