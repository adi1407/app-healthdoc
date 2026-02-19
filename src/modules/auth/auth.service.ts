import { BadRequestError, UnauthorizedError } from '../../errors/http-errors';
import { signToken } from '../../utils/jwt';
import { isDevelopment } from '../../config/env';
import * as authRepository from './auth.repository';
import { AuthResponse, OtpEntry } from './auth.types';

class AuthService {
  private otpStore: Map<string, OtpEntry> = new Map();

  private generateOtp(): string {
    return Math.floor(100000 + Math.random() * 900000).toString();
  }

  private storeOtp(phone: string, otp: string): void {
    const expiresAt = Date.now() + 5 * 60 * 1000; // 5 minutes
    this.otpStore.set(phone, { otp, expiresAt });
  }

  private validateOtp(phone: string, otp: string): boolean {
    const entry = this.otpStore.get(phone);
    
    if (!entry) {
      return false;
    }
    
    if (Date.now() > entry.expiresAt) {
      this.otpStore.delete(phone);
      return false;
    }
    
    return entry.otp === otp;
  }

  private deleteOtp(phone: string): void {
    this.otpStore.delete(phone);
  }

  private validatePhoneFormat(phone: string): boolean {
    const phoneRegex = /^\+[1-9]\d{1,14}$/;
    return phoneRegex.test(phone);
  }

  async requestOtp(phone: string): Promise<void> {
    if (!this.validatePhoneFormat(phone)) {
      throw new BadRequestError('Invalid phone format. Phone must be in E.164 format (e.g., +919999999999)');
    }

    const otp = this.generateOtp();
    this.storeOtp(phone, otp);

    if (isDevelopment) {
      console.log(`[DEV] OTP for ${phone}: ${otp}`);
    }
  }

  async verifyOtp(phone: string, otp: string): Promise<AuthResponse> {
    if (!this.validateOtp(phone, otp)) {
      throw new UnauthorizedError('Invalid or expired OTP');
    }

    let user = await authRepository.findUserByPhone(phone);
    
    if (!user) {
      user = await authRepository.createUser(phone);
    }

    const token = signToken({
      userId: user.id,
      phone: user.phone,
    });

    this.deleteOtp(phone);

    return {
      token,
      user: {
        id: user.id,
        phone: user.phone,
      },
    };
  }
}

export const authService = new AuthService();
