import { randomUUID } from 'node:crypto';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { ModerationTargetType, ReportReason, StaffRole, VerificationState } from '@prisma/client';
import { UserRole } from '@charity-connect/shared';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';

/**
 * End-to-end proof of the P3 governance, moderation and settlement-configuration modules:
 * FM-20 (FR-199, FR-200, FR-202), FM-19 (FR-188 to FR-195) and FM-22 config (FR-031, FR-214).
 */
describe('Admin operations (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let jwt: JwtService;
  const userIds: string[] = [];
  const orgIds: string[] = [];
  const reportIds: string[] = [];
  const categoryIds: number[] = [];

  async function makeUser(role: UserRole): Promise<{ id: string; token: string }> {
    const id = randomUUID();
    await prisma.user.create({
      data: {
        id,
        phoneNumber: `+2519${Math.floor(10000000 + Math.random() * 89999999)}`,
        passwordHash: 'x',
        displayName: 'U',
        role: role as never,
        phoneVerifiedAt: new Date(),
      },
    });
    userIds.push(id);
    return { id, token: jwt.sign({ sub: id, role, locale: 'am-ET' }) };
  }

  async function makeVerifiedOrg(): Promise<{ orgId: string; token: string }> {
    const orgId = randomUUID();
    const owner = await makeUser(UserRole.ORG_STAFF);
    await prisma.organization.create({
      data: {
        id: orgId,
        legalName: 'Org',
        registrationNumber: `REG-${randomUUID().slice(0, 8)}`,
        region: 'Sidama',
        city: 'Hawassa',
        contactPhone: '+251911',
        verificationState: VerificationState.VERIFIED,
        verifiedUntil: new Date(Date.now() + 1e10),
      },
    });
    await prisma.organizationStaff.create({
      data: {
        userId: owner.id,
        organizationId: orgId,
        staffRole: StaffRole.OWNER,
        invitedAt: new Date(),
        acceptedAt: new Date(),
      },
    });
    orgIds.push(orgId);
    return { orgId, token: owner.token };
  }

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
    await prisma.moderationReport.deleteMany({ where: { id: { in: reportIds } } });
    await prisma.auditLog.deleteMany({ where: { actorId: { in: userIds } } });
    await prisma.notification.deleteMany({ where: { recipientId: { in: userIds } } });
    await prisma.organization.deleteMany({ where: { id: { in: orgIds } } });
    await prisma.user.deleteMany({ where: { id: { in: userIds } } });
    await prisma.category.deleteMany({ where: { id: { in: categoryIds } } });
    await app.close();
  });

  const server = () => app.getHttpServer();

  it('FR-200: presents the governance dashboard to an administrator', async () => {
    const admin = await makeUser(UserRole.ADMINISTRATOR);
    const res = await request(server())
      .get('/api/v1/admin/dashboard')
      .set('Authorization', `Bearer ${admin.token}`)
      .expect(200);
    expect(res.body.data.organizationsByState).toBeDefined();
    expect(res.body.data).toHaveProperty('certificatesIssued');
  });

  it('FR-199: an administrator adds a cause category, readable publicly', async () => {
    const admin = await makeUser(UserRole.ADMINISTRATOR);
    const created = await request(server())
      .post('/api/v1/admin/categories')
      .set('Authorization', `Bearer ${admin.token}`)
      .send({ nameEn: 'Disaster relief', nameAm: 'የአደጋ እርዳታ', iconKey: 'disaster', sortOrder: 50 })
      .expect(201);
    categoryIds.push(created.body.data.id);
    const list = await request(server()).get('/api/v1/categories').expect(200);
    expect(list.body.data.some((c: { id: number }) => c.id === created.body.data.id)).toBe(true);
  });

  it('FR-202: the audit log is readable by an administrator and not by a donor', async () => {
    const admin = await makeUser(UserRole.ADMINISTRATOR);
    await request(server())
      .get('/api/v1/admin/audit-log')
      .set('Authorization', `Bearer ${admin.token}`)
      .expect(200);
    const donor = await makeUser(UserRole.DONOR);
    await request(server())
      .get('/api/v1/admin/audit-log')
      .set('Authorization', `Bearer ${donor.token}`)
      .expect(403);
  });

  it('FR-214: an administrator sets an organization settlement mode, and the org declares a channel', async () => {
    const org = await makeVerifiedOrg();
    const admin = await makeUser(UserRole.ADMINISTRATOR);
    await request(server())
      .post(`/api/v1/admin/organizations/${org.orgId}/settlement-mode`)
      .set('Authorization', `Bearer ${admin.token}`)
      .send({ mode: 'RECORDED', reason: 'Organization has no provider account.' })
      .expect(200);
    const channel = await request(server())
      .post('/api/v1/settlement/me/channels')
      .set('Authorization', `Bearer ${org.token}`)
      .send({ channelType: 'BANK', accountName: 'Org Account', accountNumberMasked: '****1234' })
      .expect(201);
    expect(channel.body.data.channelType).toBe('BANK');
    const profile = await request(server())
      .get('/api/v1/settlement/me')
      .set('Authorization', `Bearer ${org.token}`)
      .expect(200);
    expect(profile.body.data.mode).toBe('RECORDED');
    expect(profile.body.data.channels).toHaveLength(1);
  });

  it('FR-188 to FR-195: a report is raised, queued, and upheld with a suspension', async () => {
    const org = await makeVerifiedOrg();
    const reporter = await makeUser(UserRole.DONOR);
    const report = await request(server())
      .post('/api/v1/reports')
      .set('Authorization', `Bearer ${reporter.token}`)
      .send({
        targetType: ModerationTargetType.ORGANIZATION,
        targetId: org.orgId,
        reason: ReportReason.FRAUD_SUSPECTED,
        detail: 'Suspicious appeal.',
      })
      .expect(201);
    expect(report.body.data.reference).toBeDefined();
    reportIds.push(report.body.data.reference);

    const admin = await makeUser(UserRole.ADMINISTRATOR);
    const queue = await request(server())
      .get('/api/v1/admin/reports')
      .set('Authorization', `Bearer ${admin.token}`)
      .expect(200);
    expect(queue.body.data.some((r: { id: string }) => r.id === report.body.data.reference)).toBe(
      true,
    );

    await request(server())
      .post(`/api/v1/admin/reports/${report.body.data.reference}/resolve`)
      .set('Authorization', `Bearer ${admin.token}`)
      .send({
        outcome: 'UPHELD',
        note: 'Verified the complaint; suspending.',
        action: 'SUSPEND_ORGANIZATION',
      })
      .expect(200);

    const org2 = await prisma.organization.findUnique({ where: { id: org.orgId } });
    expect(org2?.verificationState).toBe('SUSPENDED');
  });

  it('§4.2.1.2: a donor cannot reach the moderation queue', async () => {
    const donor = await makeUser(UserRole.DONOR);
    await request(server())
      .get('/api/v1/admin/reports')
      .set('Authorization', `Bearer ${donor.token}`)
      .expect(403);
  });
});
