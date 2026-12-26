import dotenv from 'dotenv';
import path from 'path';

// Load local backend/.env first, then root .env as fallback for unset keys
dotenv.config();
dotenv.config({ path: path.resolve(process.cwd(), '../.env') });

const DEV_FALLBACK_SECRET = 'lifelink-dev-secret-change-in-production';
const jwtSecret = process.env.JWT_SECRET || DEV_FALLBACK_SECRET;

// [C7] Hard fail in production when JWT secret is absent or is the well-known dev default
if (process.env.NODE_ENV === 'production') {
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET === DEV_FALLBACK_SECRET) {
    throw new Error(
      '🔴 FATAL: JWT_SECRET is not set or is still the insecure dev default. ' +
      'Set a strong random secret (min 64 chars) in production before starting the server.'
    );
  }
}

export const config = {
  port: parseInt(process.env.PORT || '5001', 10),
  nodeEnv: process.env.NODE_ENV || 'development',
  jwtSecret,
  jwtExpiry: process.env.JWT_EXPIRY || '30d',
  corsOrigin: process.env.CORS_ORIGIN || '*',
  databaseUrl: process.env.DATABASE_URL || '',
  mlServiceUrl: process.env.ML_SERVICE_URL || 'http://localhost:8000',
  twilioAccountSid: process.env.TWILIO_ACCOUNT_SID || '',
  twilioAuthToken: process.env.TWILIO_AUTH_TOKEN || '',
  twilioPhoneNumber: process.env.TWILIO_PHONE_NUMBER || '',
};

