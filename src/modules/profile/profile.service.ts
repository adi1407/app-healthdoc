import { NotFoundError } from '../../errors/http-errors';
import * as authRepository from '../auth/auth.repository';
import { getPresignedPutUrl, presignAvatarUrl } from '../../services/s3.service';

export async function getProfile(userId: string) {
  const user = await authRepository.findUserById(userId);
  if (!user) throw new NotFoundError('User not found');
  return {
    id: user.id,
    phone: user.phone ?? '',
    name: user.name ?? undefined,
    email: user.email ?? undefined,
    avatarUrl: presignAvatarUrl(user.avatar_url) ?? (user.avatar_url?.startsWith('http') ? user.avatar_url : undefined) ?? undefined,
    gender: user.gender ?? undefined,
    address: user.address ?? undefined,
  };
}

export async function updateProfile(
  userId: string,
  updates: { name?: string; email?: string; gender?: string; address?: string }
) {
  const user = await authRepository.findUserById(userId);
  if (!user) throw new NotFoundError('User not found');
  return authRepository.updateUserProfile(userId, updates);
}

export async function getAvatarPresign(userId: string, contentType: string) {
  return getPresignedPutUrl(userId, contentType);
}

export async function updateAvatar(userId: string, avatarUrl: string) {
  const user = await authRepository.findUserById(userId);
  if (!user) throw new NotFoundError('User not found');
  return authRepository.updateUserProfile(userId, { avatar_url: avatarUrl });
}
