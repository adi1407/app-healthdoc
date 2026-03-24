import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

interface EnvConfig {
  NODE_ENV: string;
  PORT: number;
  HOST: string;
  DB_HOST: string;
  DB_PORT: number;
  DB_USER: string;
  DB_PASSWORD: string;
  DB_NAME: string;
  JWT_SECRET: string;
  MESSAGE_CENTRAL_BASE_URL: string;
  MESSAGE_CENTRAL_CUSTOMER_ID: string;
  MESSAGE_CENTRAL_KEY: string;
  AWS_REGION: string;
  AWS_ACCESS_KEY_ID: string;
  AWS_SECRET_ACCESS_KEY: string;
  S3_BUCKET_NAME: string;
  S3_AVATAR_PREFIX: string;
  S3_DOCUMENTS_PREFIX: string;
  GOOGLE_CLIENT_ID: string;
  FIREBASE_PROJECT_ID: string;
  FIREBASE_CLIENT_EMAIL: string;
  FIREBASE_PRIVATE_KEY: string;
}

function getEnvVar(key: string, defaultValue?: string): string {
  const value = process.env[key];
  if (value !== undefined && value !== '') {
    return value;
  }
  if (defaultValue !== undefined) {
    return defaultValue;
  }
  throw new Error(`Missing required environment variable: ${key}`);
}

function getEnvNumber(key: string, defaultValue?: number): number {
  const value = process.env[key];
  if (!value && defaultValue !== undefined) {
    return defaultValue;
  }
  if (!value) {
    throw new Error(`Missing required environment variable: ${key}`);
  }
  const parsed = parseInt(value, 10);
  if (isNaN(parsed)) {
    throw new Error(`Invalid number for environment variable ${key}: ${value}`);
  }
  return parsed;
}

export const env: EnvConfig = {
  NODE_ENV: getEnvVar('NODE_ENV', 'development'),
  PORT: getEnvNumber('PORT', 3000),
  HOST: getEnvVar('HOST', '0.0.0.0'),
  DB_HOST: getEnvVar('DB_HOST', 'localhost'),
  DB_PORT: getEnvNumber('DB_PORT', 5432),
  DB_USER: getEnvVar('DB_USER', 'postgres'),
  DB_PASSWORD: getEnvVar('DB_PASSWORD', ''),
  DB_NAME: getEnvVar('DB_NAME', 'postgres'),
  JWT_SECRET: getEnvVar('JWT_SECRET'),
  MESSAGE_CENTRAL_BASE_URL:
    process.env.NODE_ENV === 'production'
      ? getEnvVar('MESSAGE_CENTRAL_BASE_URL')
      : getEnvVar('MESSAGE_CENTRAL_BASE_URL', ''),
  MESSAGE_CENTRAL_CUSTOMER_ID:
    process.env.NODE_ENV === 'production'
      ? getEnvVar('MESSAGE_CENTRAL_CUSTOMER_ID')
      : getEnvVar('MESSAGE_CENTRAL_CUSTOMER_ID', ''),
  MESSAGE_CENTRAL_KEY:
    process.env.NODE_ENV === 'production' ? getEnvVar('MESSAGE_CENTRAL_KEY') : getEnvVar('MESSAGE_CENTRAL_KEY', ''),
  AWS_REGION: getEnvVar('AWS_REGION', 'ap-south-1'),
  AWS_ACCESS_KEY_ID: getEnvVar('AWS_ACCESS_KEY_ID', ''),
  AWS_SECRET_ACCESS_KEY: getEnvVar('AWS_SECRET_ACCESS_KEY', ''),
  S3_BUCKET_NAME: getEnvVar('S3_BUCKET_NAME', ''),
  S3_AVATAR_PREFIX: getEnvVar('S3_AVATAR_PREFIX', 'avatars'),
  S3_DOCUMENTS_PREFIX: getEnvVar('S3_DOCUMENTS_PREFIX', 'documents'),
  GOOGLE_CLIENT_ID:
    process.env.NODE_ENV === 'production' ? getEnvVar('GOOGLE_CLIENT_ID') : getEnvVar('GOOGLE_CLIENT_ID', ''),
  FIREBASE_PROJECT_ID:
    process.env.NODE_ENV === 'production' ? getEnvVar('FIREBASE_PROJECT_ID') : getEnvVar('FIREBASE_PROJECT_ID', ''),
  FIREBASE_CLIENT_EMAIL:
    process.env.NODE_ENV === 'production' ? getEnvVar('FIREBASE_CLIENT_EMAIL') : getEnvVar('FIREBASE_CLIENT_EMAIL', ''),
  FIREBASE_PRIVATE_KEY:
    process.env.NODE_ENV === 'production' ? getEnvVar('FIREBASE_PRIVATE_KEY') : getEnvVar('FIREBASE_PRIVATE_KEY', ''),
};

export const isProduction = env.NODE_ENV === 'production';
export const isDevelopment = env.NODE_ENV === 'development';
