import { prisma } from '../lib/prisma';
import { AppError } from '../lib/errors';
import { hashPassword, verifyPassword } from '../lib/password';
import { signAuthToken } from '../lib/jwt';

export interface PublicUser {
  id: string;
  name: string;
  email: string;
  role: string;
}

/** Strip the password hash — it must never cross the API boundary. */
const toPublicUser = (user: {
  id: string;
  name: string;
  email: string;
  role: string;
}): PublicUser => ({
  id: user.id,
  name: user.name,
  email: user.email,
  role: user.role,
});

export async function registerUser(input: { name: string; email: string; password: string }) {
  const existing = await prisma.user.findUnique({ where: { email: input.email } });
  if (existing) {
    throw new AppError(409, 'An account with this email already exists');
  }

  const user = await prisma.user.create({
    data: {
      name: input.name,
      email: input.email,
      password: await hashPassword(input.password),
    },
  });

  return { user: toPublicUser(user), token: signAuthToken({ sub: user.id, role: 'USER' }) };
}

export async function loginUser(input: { email: string; password: string }) {
  const user = await prisma.user.findUnique({ where: { email: input.email } });

  // One message for both unknown email and wrong password — no user enumeration.
  if (!user || !(await verifyPassword(input.password, user.password))) {
    throw new AppError(401, 'Invalid email or password');
  }

  return {
    user: toPublicUser(user),
    token: signAuthToken({ sub: user.id, role: user.role as 'USER' | 'ADMIN' }),
  };
}

export async function getCurrentUser(userId: string) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) {
    throw new AppError(404, 'User not found');
  }
  return toPublicUser(user);
}
