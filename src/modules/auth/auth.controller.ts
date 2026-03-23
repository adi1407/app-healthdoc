import { Request, Response, NextFunction } from 'express';
import { authService } from './auth.service';
import { RequestOtpRequest, VerifyOtpRequest, GoogleAuthRequest, AddPhoneRequest } from './auth.types';
import { BadRequestError } from '../../errors/http-errors';

export async function requestOtp(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { phone } = req.body as RequestOtpRequest;
    
    if (!phone) {
      throw new BadRequestError('Phone number is required');
    }

    await authService.requestOtp(phone);
    
    res.status(200).json({
      success: true,
      message: 'OTP sent successfully',
    });
  } catch (err) {
    next(err);
  }
}

export async function verifyOtp(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { phone, otp } = req.body as VerifyOtpRequest;
    
    if (!phone || !otp) {
      throw new BadRequestError('Phone number and OTP are required');
    }

    const result = await authService.verifyOtp(phone, otp);
    
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
}

export async function verifyGoogle(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { idToken } = req.body as GoogleAuthRequest;
    if (!idToken || typeof idToken !== 'string') {
      throw new BadRequestError('Google ID token is required');
    }
    const result = await authService.verifyGoogleToken(idToken.trim());
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
}

export async function addPhone(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.userId;
    const { phone, otp } = req.body as AddPhoneRequest;
    if (!phone || !otp) {
      throw new BadRequestError('Phone number and OTP are required');
    }
    const result = await authService.addPhone(userId, phone, otp);
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
}
