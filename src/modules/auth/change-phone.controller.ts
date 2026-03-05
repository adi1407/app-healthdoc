import { Request, Response, NextFunction } from 'express';
import * as changePhoneService from './change-phone.service';
import { BadRequestError } from '../../errors/http-errors';

export async function sendCurrentOtp(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.userId;
    const currentPhone = req.user!.phone;
    if (!currentPhone) {
      throw new BadRequestError('Phone not found in session');
    }
    await changePhoneService.sendCurrentOtp(userId, currentPhone);
    res.status(200).json({ success: true, message: 'OTP sent to your current number' });
  } catch (err) {
    next(err);
  }
}

export async function verifyCurrentOtp(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.userId;
    const currentPhone = req.user!.phone;
    const { otp } = req.body as { otp?: string };
    if (!currentPhone) {
      throw new BadRequestError('Phone not found in session');
    }
    if (!otp || typeof otp !== 'string' || otp.trim().length < 4) {
      throw new BadRequestError('OTP is required');
    }
    await changePhoneService.verifyCurrentOtp(userId, currentPhone, otp.trim());
    res.status(200).json({ success: true, message: 'Current phone verified' });
  } catch (err) {
    next(err);
  }
}

export async function requestNewPhoneOtp(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.userId;
    const currentPhone = req.user!.phone;
    const { newPhone } = req.body as { newPhone?: string };
    if (!currentPhone) {
      throw new BadRequestError('Phone not found in session');
    }
    if (!newPhone || typeof newPhone !== 'string') {
      throw new BadRequestError('New phone number is required');
    }
    await changePhoneService.requestNewPhoneOtp(userId, currentPhone, newPhone);
    res.status(200).json({ success: true, message: 'OTP sent to new number' });
  } catch (err) {
    next(err);
  }
}

export async function verifyNewAndConfirm(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.userId;
    const { otp } = req.body as { otp?: string };
    if (!otp || typeof otp !== 'string' || otp.trim().length < 4) {
      throw new BadRequestError('OTP is required');
    }
    const result = await changePhoneService.verifyNewOtpAndConfirm(userId, otp.trim());
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
}
