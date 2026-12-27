import crypto from 'crypto';
import dotenv from 'dotenv';

dotenv.config();

// Never use a hardcoded JWT secret literal; fall back to an ephemeral strong secret
// for local preview if JWT_SECRET is unset in the environment.
const EPHEMERAL_JWT_SECRET = crypto.randomBytes(32).toString('hex');

export const ENV = {
  PORT: Number(process.env.PORT || 3000),
  NODE_ENV: process.env.NODE_ENV || 'development',
  CLIENT_URL: process.env.CLIENT_URL || '',
  DB_HOST: process.env.DB_HOST || '',
  DB_PORT: Number(process.env.DB_PORT || 3306),
  DB_USER: process.env.DB_USER || '',
  DB_PASSWORD: process.env.DB_PASSWORD || '',
  DB_NAME: process.env.DB_NAME || 'urbanmart_db',
  JWT_SECRET: process.env.JWT_SECRET && process.env.JWT_SECRET.trim().length >= 16
    ? process.env.JWT_SECRET.trim()
    : EPHEMERAL_JWT_SECRET,
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '7d',
  ADMIN_INITIAL_PASSWORD: process.env.ADMIN_INITIAL_PASSWORD || '',
  ADMIN_INITIAL_EMAIL: (process.env.ADMIN_INITIAL_EMAIL || 'admin@urbanmart.store').toLowerCase().trim(),
};
