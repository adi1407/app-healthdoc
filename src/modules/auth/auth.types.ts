export interface RequestOtpRequest {
  phone: string;
}

export interface VerifyOtpRequest {
  phone: string;
  otp: string;
}

export interface GoogleAuthRequest {
  idToken: string;
}

export interface AddPhoneRequest {
  phone: string;
  otp: string;
}

export interface AuthResponse {
  token: string;
  user: {
    id: string;
    phone: string;
    name?: string;
    email?: string;
    avatarUrl?: string;
    gender?: string;
    address?: string;
  };
}

export interface User {
  id: string;
  phone: string | null;
  google_id?: string | null;
  firebase_uid?: string | null;
  name?: string | null;
  email?: string | null;
  avatar_url?: string | null;
  gender?: string | null;
  address?: string | null;
  created_at: Date;
  updated_at: Date;
}

export interface ProfileUpdate {
  name?: string;
  email?: string;
  avatar_url?: string;
  gender?: string;
  address?: string;
}

export interface OtpEntry {
  otp: string;
  expiresAt: number;
}
