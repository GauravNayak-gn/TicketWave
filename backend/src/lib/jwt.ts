import jwt from 'jsonwebtoken';

const secret = process.env.JWT_SECRET || 'dev-secret-change-me';
const expiresIn = (process.env.JWT_EXPIRES_IN || '7d') as jwt.SignOptions['expiresIn'];

export interface AuthTokenPayload {
  sub: string;
  role: 'USER' | 'ADMIN';
}

export function signAuthToken(payload: AuthTokenPayload): string {
  return jwt.sign(payload, secret, { expiresIn });
}

export function verifyAuthToken(token: string): AuthTokenPayload {
  return jwt.verify(token, secret) as AuthTokenPayload;
}
