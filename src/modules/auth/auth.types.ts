export interface RequestOtpRequest {
  phone: string;
}

export interface VerifyOtpRequest {
  phone: string;
  otp: string;
}

export interface AuthResponse {
  token: string;
  user: {
    id: string;
    phone: string;
  };
}

export interface User {
  id: string;
  phone: string;
  created_at: Date;
  updated_at: Date;
}

export interface OtpEntry {
  otp: string;
  expiresAt: number;
}
