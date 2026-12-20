import { randomUUID } from 'node:crypto';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { StaffRole, VerificationState } from '@prisma/client';
import { UserRole } from '@charity-connect/shared';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';

/**
 * End-to-end proof of FM-15 (FR-147 to FR-149) and of the P3 headline chain: a verified
 * organization publishes a need, closes it, and publishes an impact update, which then shows on
 * the need. An update against an open need is refused, and against another organization's need.
 */
describe('Impact reporting (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let jwt: JwtService;
  let categoryId: number;
  const userIds: string[] = [];
  const orgIds: string[] = [];
  const needIds: string[] = [];
  const postIds: string[] = [];

  async function makeVerifiedOrg(): Promise<{ orgId: string; token: string }> {
    const orgId = randomUUID();
    const ownerId = randomUUID();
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
    await prisma.user.create({
      data: {
        id: ownerId,
        phoneNumber: `+2519${Math.floor(10000000 + Math.random() * 89999999)}`,
        passwordHash: 'x',
        displayName: 'Owner',
        role: UserRole.ORG_STAFF as never,
        phoneVerifiedAt: new Date(),
      },
    });
    await prisma.organizationStaff.create({
      data: {
        userId: ownerId,
        organizationId: orgId,
        staffRole: StaffRole.OWNER,
        invitedAt: new Date(),
        acceptedAt: new Date(),
      },
    });
    orgIds.push(orgId);
    userIds.push(ownerId);
    return { orgId, token: jwt.sign({ sub: ownerId, role: UserRole.ORG_STAFF, locale: 'am-ET' }) };
  }

  async function publishNeed(token: string): Promise<string> {
    const res = await request(app.getHttpServer())
      .post('/api/v1/needs')
      .set('Authorization', `Bearer ${token}`)
      .send({
        title: 'Clinic fund',
        description: 'Funds for a rural clinic in Sidama zone.',
        categoryId,
        needType: 'MONEY',
        targetAmount: 10000,
      })
      .expect(201);
    needIds.push(res.body.data.id);
    return res.body.data.id as string;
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
    const category = await prisma.category.create({
      data: { nameEn: 'Health', nameAm: 'ጤና', iconKey: 'health', sortOrder: 98 },
    });
    categoryId = category.id;
  });

  afterAll(async () => {
    await prisma.post.deleteMany({ where: { id: { in: postIds } } });
    await prisma.need.deleteMany({ where: { id: { in: needIds } } });
    await prisma.auditLog.deleteMany({ where: { actorId: { in: userIds } } });
    await prisma.organization.deleteMany({ where: { id: { in: orgIds } } });
    await prisma.user.deleteMany({ where: { id: { in: userIds } } });
    await prisma.category.deleteMany({ where: { id: categoryId } });
    await app.close();
  });

  const server = () => app.getHttpServer();

  it('FR-147: refuses an impact update against a still-open need', async () => {
    const org = await makeVerifiedOrg();
    const needId = await publishNeed(org.token);
    await request(server())
      .post('/api/v1/posts/impact')
      .set('Authorization', `Bearer ${org.token}`)
      .send({ needId, body: 'We spent the funds on medicines and staff.' })
      .expect(409);
  });

  it('FR-147 to FR-149: publishes an impact update on a closed need and shows it on the need', async () => {
    const org = await makeVerifiedOrg();
    const needId = await publishNeed(org.token);
    await request(server())
      .post(`/api/v1/needs/${needId}/close`)
      .set('Authorization', `Bearer ${org.token}`)
      .send({ reason: 'Target met off-platform.' })
      .expect(200);

    const post = await request(server())
      .post('/api/v1/posts/impact')
      .set('Authorization', `Bearer ${org.token}`)
      .send({
        needId,
        body: 'The clinic received medicines for 200 patients.',
        amountApplied: 10000,
        beneficiariesReached: 200,
      })
      .expect(201);
    postIds.push(post.body.data.id);

    const onNeed = await request(server()).get(`/api/v1/needs/${needId}/posts`).expect(200);
    expect(onNeed.body.data.some((p: { id: string }) => p.id === post.body.data.id)).toBe(true);
  });

  it("I-5: cannot publish an impact update against another organization's need", async () => {
    const owner = await makeVerifiedOrg();
    const other = await makeVerifiedOrg();
    const needId = await publishNeed(owner.token);
    await request(server())
      .post('/api/v1/posts/impact')
      .set('Authorization', `Bearer ${other.token}`)
      .send({ needId, body: 'Trying to report on a need that is not ours.' })
      .expect(403);
  });
});
