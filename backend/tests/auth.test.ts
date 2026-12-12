import { prisma } from '../src/lib/prisma';
import { api, auth, registerUser, resetDatabase, uniqueEmail } from './helpers';

beforeEach(resetDatabase);

describe('POST /api/auth/register', () => {
  it('creates an account and returns the user plus a JWT', async () => {
    const res = await api.post('/api/auth/register').send({
      name: 'Ada Lovelace',
      email: 'ada@example.com',
      password: 'Sup3rSecure!',
    });

    expect(res.status).toBe(201);
    expect(res.body.user).toMatchObject({
      name: 'Ada Lovelace',
      email: 'ada@example.com',
      role: 'USER',
    });
    // The plain password must never appear in a response.
    expect(res.body.user.password).toBeUndefined();
    expect(typeof res.body.token).toBe('string');
    expect(res.body.token.split('.')).toHaveLength(3); // header.payload.signature
  });

  it('normalises name and email (trim + lowercase)', async () => {
    const res = await api
      .post('/api/auth/register')
      .send({ name: '  Grace Hopper  ', email: '  GRACE@Example.COM ', password: 'Sup3rSecure!' });

    expect(res.status).toBe(201);
    expect(res.body.user.name).toBe('Grace Hopper');
    expect(res.body.user.email).toBe('grace@example.com');
  });

  it('stores a bcrypt hash instead of the plain password', async () => {
    await api
      .post('/api/auth/register')
      .send({ name: 'Ada', email: 'hash@example.com', password: 'Sup3rSecure!' });

    const dbUser = await prisma.user.findUnique({ where: { email: 'hash@example.com' } });
    expect(dbUser).not.toBeNull();
    expect(dbUser!.password).not.toBe('Sup3rSecure!');
    expect(dbUser!.password.startsWith('$2')).toBe(true);
  });

  it('rejects a duplicate email with 409 and a clear message', async () => {
    const email = uniqueEmail();
    await api.post('/api/auth/register').send({ name: 'First', email, password: 'Sup3rSecure!' });

    const res = await api.post('/api/auth/register').send({ name: 'Second', email, password: 'Sup3rSecure!' });

    expect(res.status).toBe(409);
    expect(res.body.message).toMatch(/already exists/i);
  });

  it('rejects a malformed email with 400', async () => {
    const res = await api
      .post('/api/auth/register')
      .send({ name: 'Ada', email: 'not-an-email', password: 'Sup3rSecure!' });

    expect(res.status).toBe(400);
    expect(res.body.message).toBeDefined();
  });

  it('rejects passwords shorter than 8 characters with 400', async () => {
    const res = await api
      .post('/api/auth/register')
      .send({ name: 'Ada', email: uniqueEmail(), password: 'short' });

    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/8 characters/i);
  });

  it('rejects a missing or too-short name with 400', async () => {
    const res = await api
      .post('/api/auth/register')
      .send({ name: 'A', email: uniqueEmail(), password: 'Sup3rSecure!' });

    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/name/i);
  });
});

describe('POST /api/auth/login', () => {
  it('returns a token for valid credentials', async () => {
    const { user, password } = await registerUser();

    const res = await api.post('/api/auth/login').send({ email: user.email, password });

    expect(res.status).toBe(200);
    expect(res.body.token).toBeDefined();
    expect(res.body.user.email).toBe(user.email);
  });

  it('rejects a wrong password with 401 and a clear message', async () => {
    const { user } = await registerUser();

    const res = await api.post('/api/auth/login').send({ email: user.email, password: 'WrongPassword1!' });

    expect(res.status).toBe(401);
    expect(res.body.message).toMatch(/invalid email or password/i);
  });

  it('rejects an unknown email with the same 401 message (no user enumeration)', async () => {
    const res = await api.post('/api/auth/login').send({ email: 'ghost@example.com', password: 'Whatever123!' });

    expect(res.status).toBe(401);
    expect(res.body.message).toMatch(/invalid email or password/i);
  });
});

describe('GET /api/auth/me', () => {
  it('returns the authenticated user for a valid token', async () => {
    const { user, token } = await registerUser();

    const res = await api.get('/api/auth/me').set(auth(token));

    expect(res.status).toBe(200);
    expect(res.body.user.id).toBe(user.id);
    expect(res.body.user.password).toBeUndefined();
  });

  it('requires authentication — 401 without a token', async () => {
    const res = await api.get('/api/auth/me');

    expect(res.status).toBe(401);
    expect(res.body.message).toBeDefined();
  });

  it('rejects a tampered token with 401', async () => {
    const { token } = await registerUser();
    const forged = token.slice(0, -3) + 'xxx';

    const res = await api.get('/api/auth/me').set(auth(forged));

    expect(res.status).toBe(401);
    expect(res.body.message).toMatch(/invalid or expired token/i);
  });
});
