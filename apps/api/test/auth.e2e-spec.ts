import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';
import { SMS_SENDER, SmsSender } from '../src/modules/auth/sms/sms-sender';

/**
 * End-to-end proof of the FM-01 account flow (FR-002 to FR-011). The SMS driver is replaced
 * with a capturing fake so the one-time code can be read and submitted, as a user would. The
 * lockout counters are cleared between tests so intentional failures in one do not leak.
 */
describe('Auth (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  const sent: { to: string; message: string }[] = [];
  const createdPhones: string[] = [];

  const uniquePhone = (): string => {
    const phone = `+2519${Math.floor(10000000 + Math.random() * 89999999)}`;
    createdPhones.push(phone);
    return phone;
  };
  const lastCode = (): string => {
    const match = /code is (\d+)/.exec(sent[sent.length - 1]!.message);
    return match![1]!;
  };

  const capture: SmsSender = {
    send: (to, message) => {
      sent.push({ to, message });
      return Promise.resolve();
    },
  };

  beforeAll(async () => {
    const moduleRef: TestingModule = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(SMS_SENDER)
      .useValue(capture)
      .compile();

    app = moduleRef.createNestApplication();
    app.setGlobalPrefix('api/v1');
    app.useGlobalPipes(
      new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }),
    );
    prisma = app.get(PrismaService);
    await app.init();
  });

  afterEach(async () => {
    await prisma.loginAttempt.deleteMany({});
  });

  afterAll(async () => {
    // Remove the test accounts. Their audit rows reference them (ON DELETE RESTRICT, I-7), so
    // clear those first; otp_codes and refresh_tokens cascade with the user.
    const users = await prisma.user.findMany({ where: { phoneNumber: { in: createdPhones } } });
    const ids = users.map((u) => u.id);
    await prisma.auditLog.deleteMany({ where: { actorId: { in: ids } } });
    await prisma.user.deleteMany({ where: { id: { in: ids } } });
    await app.close();
  });

  const server = () => app.getHttpServer();

  /** Register, verify and return a usable session for the given phone. */
  async function registerAndVerify(phone: string, password = 'passphrase1'): Promise<void> {
    await request(server())
      .post('/api/v1/auth/register')
      .send({ displayName: 'Test Donor', phoneNumber: phone, password })
      .expect(201);
    const code = lastCode();
    await request(server())
      .post('/api/v1/auth/verify-code')
      .send({ phoneNumber: phone, code })
      .expect(200);
  }

  it('FR-002: registers a donor and sends a verification code', async () => {
    const phone = uniquePhone();
    const res = await request(server())
      .post('/api/v1/auth/register')
      .send({ displayName: 'Abebe', phoneNumber: phone, password: 'passphrase1' })
      .expect(201);
    expect(res.body.data.userId).toBeDefined();
    expect(sent[sent.length - 1]!.to).toBe(phone);
  });

  it('FR-003: rejects a registration whose telephone number is already held', async () => {
    const phone = uniquePhone();
    await request(server())
      .post('/api/v1/auth/register')
      .send({ displayName: 'First', phoneNumber: phone, password: 'passphrase1' })
      .expect(201);
    await request(server())
      .post('/api/v1/auth/register')
      .send({ displayName: 'Second', phoneNumber: phone, password: 'passphrase1' })
      .expect(409);
  });

  it('FR-004: rejects a pass phrase below the minimum strength', async () => {
    await request(server())
      .post('/api/v1/auth/register')
      .send({ displayName: 'Weak', phoneNumber: uniquePhone(), password: 'short' })
      .expect(400);
  });

  it('I-6: rejects a registration carrying an unknown property', async () => {
    await request(server())
      .post('/api/v1/auth/register')
      .send({ displayName: 'X', phoneNumber: uniquePhone(), password: 'passphrase1', admin: true })
      .expect(400);
  });

  it('FR-005: refuses a wrong code and accepts the right one', async () => {
    const phone = uniquePhone();
    await request(server())
      .post('/api/v1/auth/register')
      .send({ displayName: 'Code', phoneNumber: phone, password: 'passphrase1' })
      .expect(201);
    await request(server())
      .post('/api/v1/auth/verify-code')
      .send({ phoneNumber: phone, code: '000000' })
      .expect(400);
    await request(server())
      .post('/api/v1/auth/verify-code')
      .send({ phoneNumber: phone, code: lastCode() })
      .expect(200);
  });

  it('FR-005: refuses sign-in before the number is verified', async () => {
    const phone = uniquePhone();
    await request(server())
      .post('/api/v1/auth/register')
      .send({ displayName: 'Unverified', phoneNumber: phone, password: 'passphrase1' })
      .expect(201);
    await request(server())
      .post('/api/v1/auth/login')
      .send({ phoneNumber: phone, password: 'passphrase1' })
      .expect(401);
  });

  it('FR-006: signs in a verified user and admits the token to /me', async () => {
    const phone = uniquePhone();
    await registerAndVerify(phone);
    const login = await request(server())
      .post('/api/v1/auth/login')
      .send({ phoneNumber: phone, password: 'passphrase1' })
      .expect(200);
    const token = login.body.data.accessToken as string;
    expect(token).toBeDefined();

    const me = await request(server())
      .get('/api/v1/me')
      .set('Authorization', `Bearer ${token}`)
      .expect(200);
    expect(me.body.data.phoneNumber).toBe(phone);
    expect(me.body.data.passwordHash).toBeUndefined();
  });

  it('FR-006: refuses /me without a token', async () => {
    await request(server()).get('/api/v1/me').expect(401);
  });

  it('FR-007: rotates on refresh and refuses a refresh token after logout', async () => {
    const phone = uniquePhone();
    await registerAndVerify(phone);
    const login = await request(server())
      .post('/api/v1/auth/login')
      .send({ phoneNumber: phone, password: 'passphrase1' })
      .expect(200);
    const refreshToken = login.body.data.refreshToken as string;

    await request(server()).post('/api/v1/auth/refresh').send({ refreshToken }).expect(200);
    // The old token was rotated out, so it no longer refreshes.
    await request(server()).post('/api/v1/auth/refresh').send({ refreshToken }).expect(401);

    const second = await request(server())
      .post('/api/v1/auth/login')
      .send({ phoneNumber: phone, password: 'passphrase1' })
      .expect(200);
    const live = second.body.data.refreshToken as string;
    await request(server()).post('/api/v1/auth/logout').send({ refreshToken: live }).expect(200);
    await request(server()).post('/api/v1/auth/refresh').send({ refreshToken: live }).expect(401);
  });

  it('FR-010: changes the pass phrase only after the current one is re-entered', async () => {
    const phone = uniquePhone();
    await registerAndVerify(phone, 'passphrase1');
    const login = await request(server())
      .post('/api/v1/auth/login')
      .send({ phoneNumber: phone, password: 'passphrase1' })
      .expect(200);
    const token = login.body.data.accessToken as string;

    await request(server())
      .post('/api/v1/auth/change-password')
      .set('Authorization', `Bearer ${token}`)
      .send({ currentPassword: 'wrong-one', newPassword: 'newpass123' })
      .expect(401);
    await request(server())
      .post('/api/v1/auth/change-password')
      .set('Authorization', `Bearer ${token}`)
      .send({ currentPassword: 'passphrase1', newPassword: 'newpass123' })
      .expect(200);

    // The new pass phrase works; the old one no longer does.
    await request(server())
      .post('/api/v1/auth/login')
      .send({ phoneNumber: phone, password: 'newpass123' })
      .expect(200);
    await request(server())
      .post('/api/v1/auth/login')
      .send({ phoneNumber: phone, password: 'passphrase1' })
      .expect(401);
  });

  it('FR-011: locks sign-in after the configured number of failures', async () => {
    const phone = uniquePhone();
    await registerAndVerify(phone);
    // Five wrong attempts (LOGIN_MAX_ATTEMPTS default) then the sixth is locked out.
    for (let i = 0; i < 5; i++) {
      await request(server())
        .post('/api/v1/auth/login')
        .send({ phoneNumber: phone, password: 'definitely-wrong' })
        .expect(401);
    }
    await request(server())
      .post('/api/v1/auth/login')
      .send({ phoneNumber: phone, password: 'passphrase1' })
      .expect(429);
  });
});
