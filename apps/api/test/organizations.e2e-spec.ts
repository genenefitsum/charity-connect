import { randomUUID } from 'node:crypto';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { UserRole } from '@charity-connect/shared';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';

/**
 * End-to-end proof of FM-02 (FR-014 to FR-028). A donor applies and becomes the owner of a
 * PENDING organization; documents are uploaded and type-checked; an administrator works the
 * queue and takes each decision; every decision lands in the audit log; and a legal document is
 * reachable only by the owning organization or an administrator (§4.2.1.3).
 */
describe('Organizations (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let jwt: JwtService;

  const userIds: string[] = [];
  const orgIds: string[] = [];

  const PDF = Buffer.from('%PDF-1.4\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF\n');

  async function makeUser(role: UserRole): Promise<{ id: string; token: string }> {
    const id = randomUUID();
    await prisma.user.create({
      data: {
        id,
        phoneNumber: `+2519${Math.floor(10000000 + Math.random() * 89999999)}`,
        passwordHash: 'x',
        displayName: role === UserRole.ADMINISTRATOR ? 'Admin' : 'Applicant',
        email: `${id}@example.et`,
        role: role as never,
        phoneVerifiedAt: new Date(),
      },
    });
    userIds.push(id);
    return { id, token: jwt.sign({ sub: id, role, locale: 'am-ET' }) };
  }

  const validApplication = () => ({
    legalName: 'Test Organization',
    registrationNumber: `REG-${randomUUID().slice(0, 8)}`,
    region: 'Sidama',
    city: 'Hawassa',
    about: 'We serve the community of Hawassa with food and shelter.',
    contactPhone: '+251911223344',
  });

  beforeAll(async () => {
    const moduleRef: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleRef.createNestApplication();
    app.setGlobalPrefix('api/v1');
    app.useGlobalPipes(
      new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }),
    );
    prisma = app.get(PrismaService);
    jwt = app.get(JwtService);
    await app.init();
  });

  afterAll(async () => {
    await prisma.auditLog.deleteMany({ where: { actorId: { in: userIds } } });
    await prisma.notification.deleteMany({ where: { recipientId: { in: userIds } } });
    await prisma.organization.deleteMany({ where: { id: { in: orgIds } } });
    await prisma.user.deleteMany({ where: { id: { in: userIds } } });
    await app.close();
  });

  const server = () => app.getHttpServer();

  async function applyAsNewOwner(): Promise<{ ownerToken: string; orgId: string }> {
    const owner = await makeUser(UserRole.DONOR);
    const res = await request(server())
      .post('/api/v1/organizations')
      .set('Authorization', `Bearer ${owner.token}`)
      .send(validApplication())
      .expect(201);
    const orgId = res.body.data.id as string;
    orgIds.push(orgId);
    return { ownerToken: owner.token, orgId };
  }

  it('FR-014/FR-017: an application creates a PENDING organization owned by the applicant', async () => {
    const res = await request(server())
      .post('/api/v1/organizations')
      .set('Authorization', `Bearer ${(await makeUser(UserRole.DONOR)).token}`)
      .send(validApplication())
      .expect(201);
    expect(res.body.data.verificationState).toBe('PENDING');
    orgIds.push(res.body.data.id);
  });

  it('FR-016: accepts a PDF document and rejects an unsupported type', async () => {
    const { ownerToken, orgId } = await applyAsNewOwner();
    await request(server())
      .post(`/api/v1/organizations/${orgId}/documents`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .field('documentType', 'LICENCE')
      .attach('file', PDF, { filename: 'licence.pdf', contentType: 'application/pdf' })
      .expect(201);
    await request(server())
      .post(`/api/v1/organizations/${orgId}/documents`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .field('documentType', 'BYLAW')
      .attach('file', Buffer.from('not a real document'), {
        filename: 'x.txt',
        contentType: 'text/plain',
      })
      .expect(400);
  });

  it('FR-018 to FR-023: an administrator verifies an application and the decision is audited', async () => {
    const { orgId } = await applyAsNewOwner();
    const admin = await makeUser(UserRole.ADMINISTRATOR);

    const queue = await request(server())
      .get('/api/v1/admin/organizations')
      .set('Authorization', `Bearer ${admin.token}`)
      .expect(200);
    expect(queue.body.data.some((o: { id: string }) => o.id === orgId)).toBe(true);

    const approve = await request(server())
      .post(`/api/v1/admin/organizations/${orgId}/approve`)
      .set('Authorization', `Bearer ${admin.token}`)
      .send({ validityMonths: 12 })
      .expect(200);
    expect(approve.body.data.verificationState).toBe('VERIFIED');
    expect(approve.body.data.verifiedUntil).toBeTruthy();

    const audit = await prisma.auditLog.findFirst({
      where: { action: 'organization.verified', targetId: orgId, actorId: admin.id },
    });
    expect(audit).toBeTruthy();
  });

  it('FR-021: rejects an application with a reason recorded in the audit log', async () => {
    const { orgId } = await applyAsNewOwner();
    const admin = await makeUser(UserRole.ADMINISTRATOR);
    await request(server())
      .post(`/api/v1/admin/organizations/${orgId}/reject`)
      .set('Authorization', `Bearer ${admin.token}`)
      .send({ reason: 'Registration number does not match the register.' })
      .expect(200);
    const audit = await prisma.auditLog.findFirst({
      where: { action: 'organization.rejected', targetId: orgId },
    });
    expect((audit?.afterValue as { reason?: string } | null)?.reason).toContain('register');
  });

  it('FR-022: returning for documents keeps the organization PENDING', async () => {
    const { orgId } = await applyAsNewOwner();
    const admin = await makeUser(UserRole.ADMINISTRATOR);
    const res = await request(server())
      .post(`/api/v1/admin/organizations/${orgId}/request-documents`)
      .set('Authorization', `Bearer ${admin.token}`)
      .send({ note: 'The certificate is illegible; please re-upload.' })
      .expect(200);
    expect(res.body.data.verificationState).toBe('PENDING');
  });

  it('FR-027/FR-028: suspends a verified organization and reinstates it', async () => {
    const { orgId } = await applyAsNewOwner();
    const admin = await makeUser(UserRole.ADMINISTRATOR);
    await request(server())
      .post(`/api/v1/admin/organizations/${orgId}/approve`)
      .set('Authorization', `Bearer ${admin.token}`)
      .send({})
      .expect(200);
    const suspended = await request(server())
      .post(`/api/v1/admin/organizations/${orgId}/suspend`)
      .set('Authorization', `Bearer ${admin.token}`)
      .send({ reason: 'Complaint under investigation.' })
      .expect(200);
    expect(suspended.body.data.verificationState).toBe('SUSPENDED');
    const reinstated = await request(server())
      .post(`/api/v1/admin/organizations/${orgId}/reinstate`)
      .set('Authorization', `Bearer ${admin.token}`)
      .send({})
      .expect(200);
    expect(reinstated.body.data.verificationState).toBe('VERIFIED');
  });

  it('§4.2.1.2: a non-administrator is refused on the verification queue', async () => {
    const donor = await makeUser(UserRole.DONOR);
    await request(server())
      .get('/api/v1/admin/organizations')
      .set('Authorization', `Bearer ${donor.token}`)
      .expect(403);
  });

  it('§4.2.1.3: a legal document is reachable by its owner and an administrator, not by others', async () => {
    const { ownerToken, orgId } = await applyAsNewOwner();
    const upload = await request(server())
      .post(`/api/v1/organizations/${orgId}/documents`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .field('documentType', 'LICENCE')
      .attach('file', PDF, { filename: 'licence.pdf', contentType: 'application/pdf' })
      .expect(201);
    const documentId = upload.body.data.id as string;
    const path = `/api/v1/organizations/${orgId}/documents/${documentId}`;

    await request(server()).get(path).set('Authorization', `Bearer ${ownerToken}`).expect(200);

    const admin = await makeUser(UserRole.ADMINISTRATOR);
    await request(server()).get(path).set('Authorization', `Bearer ${admin.token}`).expect(200);

    const stranger = await makeUser(UserRole.DONOR);
    await request(server()).get(path).set('Authorization', `Bearer ${stranger.token}`).expect(403);

    // Guessing an unknown document id under the same organization yields 404, not a file.
    await request(server())
      .get(`/api/v1/organizations/${orgId}/documents/${randomUUID()}`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .expect(404);
  });
});
