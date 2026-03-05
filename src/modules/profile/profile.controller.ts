import { Request, Response, NextFunction } from 'express';
import * as profileService from './profile.service';
import { BadRequestError } from '../../errors/http-errors';
import { presignAvatarUrl } from '../../services/s3.service';

export async function getProfile(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.userId;
    const profile = await profileService.getProfile(userId);
    res.json(profile);
  } catch (err) {
    next(err);
  }
}

const GENDER_VALUES = ['male', 'female', 'other', 'prefer_not_to_say'];

export async function updateProfile(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.userId;
    const { name, email, gender, address } = req.body as { name?: string; email?: string; gender?: string; address?: string };
    if (name !== undefined && (typeof name !== 'string' || name.trim().length < 2 || name.length > 100)) {
      throw new BadRequestError('Name must be 2-100 characters');
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (email !== undefined && email !== '' && !emailRegex.test(email)) {
      throw new BadRequestError('Invalid email format');
    }
    if (gender !== undefined && gender !== '' && !GENDER_VALUES.includes(gender.toLowerCase())) {
      throw new BadRequestError('Invalid gender value');
    }
    if (address !== undefined && typeof address !== 'string' && address !== null) {
      throw new BadRequestError('Address must be a string');
    }
    const user = await profileService.updateProfile(userId, {
      name: name?.trim(),
      email: email?.trim() || undefined,
      gender: gender?.trim() || undefined,
      address: typeof address === 'string' ? address.trim() || undefined : undefined,
    });
    res.json({
      id: user.id,
      phone: user.phone,
      name: user.name ?? undefined,
      email: user.email ?? undefined,
      avatarUrl: presignAvatarUrl(user.avatar_url) ?? undefined,
      gender: user.gender ?? undefined,
      address: user.address ?? undefined,
    });
  } catch (err) {
    next(err);
  }
}

export async function presignAvatar(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.userId;
    const { contentType } = req.body as { contentType?: string };
    if (!contentType || typeof contentType !== 'string') {
      throw new BadRequestError('contentType is required');
    }
    const result = await profileService.getAvatarPresign(userId, contentType);
    res.json(result);
  } catch (err) {
    next(err);
  }
}

export async function updateAvatar(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.userId;
    const { avatarUrl } = req.body as { avatarUrl?: string };
    if (avatarUrl !== undefined && typeof avatarUrl !== 'string') {
      throw new BadRequestError('avatarUrl must be a string');
    }
    const user = await profileService.updateAvatar(userId, avatarUrl ?? '');
    res.json({
      id: user.id,
      phone: user.phone,
      name: user.name ?? undefined,
      email: user.email ?? undefined,
      avatarUrl: presignAvatarUrl(user.avatar_url) ?? undefined,
      gender: user.gender ?? undefined,
      address: user.address ?? undefined,
    });
  } catch (err) {
    next(err);
  }
}
