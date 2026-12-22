import { randomUUID } from 'node:crypto';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { FollowSubjectType, VerificationState } from '@prisma/client';
import { UserRole } from '@charity-connect/shared';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';

/**
 * End-to-end proof of FM-05 (revised Chapter 3, FR-041 to FR-043). A registered donor follows a
 * verified organization and a cause category, reads back each list, and ceases to follow at any
 * time. A repeated follow is idempotent; a follow of an organization that is not verified is
 * refused; and the two followable kinds are the only ones accepted.
 */
describe('Following (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let jwt: JwtService;

  let categoryId: number;
  let verifiedOrgId: string;
  let pendingOrgId: string;
  const userIds: string[] = [];
  const marker = randomUUID().slice(0, 8);

  async function makeDonor(): Promise<{ id: string; token: string }> {
    const id = randomUUID();
    await prisma.user.create({
      data: {
        id,
        phoneNumber: `+2519${Math.floor(10000000 + Math.random() * 89999999)}`,
        passwordHash: 'x',
        displayName: 'Donor',
        role: UserRole.DONOR as never,
        phoneVerifiedAt: new Date(),
      },
    });
    await prisma.donorProfile.create({ data: { userId: id } });
    userIds.push(id);
    return { id, token: jwt.sign({ sub: id, role: UserRole.DONOR, locale: 'am-ET' }) };
  }

  async function makeOrg(state: VerificationState): Promise<string> {
    const id = randomUUID();
    await prisma.organization.create({
      data: {
        id,
        legalName: `Org ${marker}`,
        registrationNumber: `REG-${randomUUID().slice(0, 8)}`,
        region: 'Sidama',
        city: 'Hawassa',
        contactPhone: '+251911',
        verificationState: state,
        verifiedUntil: state === VerificationState.VERIFIED ? new Date(Date.now() + 1e10) : null,
      },
    });
    return id;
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
      data: { nameEn: `Relief ${marker}`, nameAm: 'እርዳታ', iconKey: 'relief', sortOrder: 96 },
    });
    categoryId = category.id;
    verifiedOrgId = await makeOrg(VerificationState.VERIFIED);
    pendingOrgId = await makeOrg(VerificationState.PENDING);
  });

  afterAll(async () => {
    await prisma.follow.deleteMany({ where: { followerId: { in: userIds } } });
    await prisma.donorProfile.deleteMany({ where: { userId: { in: userIds } } });
    await prisma.user.deleteMany({ where: { id: { in: userIds } } });
    await prisma.organization.deleteMany({ where: { id: { in: [verifiedOrgId, pendingOrgId] } } });
    await prisma.category.deleteMany({ where: { id: categoryId } });
    await app.close();
  });

  const server = () => app.getHttpServer();

  it('FR-041: follows a verified organization and lists it', async () => {
    const donor = await makeDonor();

    const created = await request(server())
      .post('/api/v1/following')
      .set('Authorization', `Bearer ${donor.token}`)
      .send({ subjectType: FollowSubjectType.ORGANIZATION, subjectId: verifiedOrgId })
      .expect(201);
    expect(created.body.data.follow.subjectId).toBe(verifiedOrgId);
    expect(created.body.data.followerCount).toBeGreaterThanOrEqual(1);

    const list = await request(server())
      .get('/api/v1/following?subjectType=ORGANIZATION')
      .set('Authorization', `Bearer ${donor.token}`)
      .expect(200);
    const ids = list.body.data.map((f: { subjectId: string }) => f.subjectId);
    expect(ids).toContain(verifiedOrgId);
  });

  it('FR-042: follows a cause category and lists it', async () => {
    const donor = await makeDonor();

    await request(server())
      .post('/api/v1/following')
      .set('Authorization', `Bearer ${donor.token}`)
      .send({ subjectType: FollowSubjectType.CATEGORY, subjectId: String(categoryId) })
      .expect(201);

    const list = await request(server())
      .get('/api/v1/following?subjectType=CATEGORY')
      .set('Authorization', `Bearer ${donor.token}`)
      .expect(200);
    const ids = list.body.data.map((f: { subjectId: string }) => f.subjectId);
    expect(ids).toContain(String(categoryId));
  });

  it('FR-041: a repeated follow is idempotent, not a duplicate', async () => {
    const donor = await makeDonor();
    const body = { subjectType: FollowSubjectType.ORGANIZATION, subjectId: verifiedOrgId };

    await request(server())
      .post('/api/v1/following')
      .set('Authorization', `Bearer ${donor.token}`)
      .send(body)
      .expect(201);
    await request(server())
      .post('/api/v1/following')
      .set('Authorization', `Bearer ${donor.token}`)
      .send(body)
      .expect(201);

    const count = await prisma.follow.count({
      where: { followerId: donor.id, subjectType: FollowSubjectType.ORGANIZATION },
    });
    expect(count).toBe(1);
  });

  it('FR-043: ceases to follow, removing it from the list', async () => {
    const donor = await makeDonor();
    await request(server())
      .post('/api/v1/following')
      .set('Authorization', `Bearer ${donor.token}`)
      .send({ subjectType: FollowSubjectType.ORGANIZATION, subjectId: verifiedOrgId })
      .expect(201);

    const removed = await request(server())
      .delete(`/api/v1/following/ORGANIZATION/${verifiedOrgId}`)
      .set('Authorization', `Bearer ${donor.token}`)
      .expect(200);
    expect(removed.body.data.removed).toBe(true);

    const list = await request(server())
      .get('/api/v1/following')
      .set('Authorization', `Bearer ${donor.token}`)
      .expect(200);
    expect(list.body.data).toHaveLength(0);
  });

  it('FR-041: refuses to follow an organization that is not verified', async () => {
    const donor = await makeDonor();
    await request(server())
      .post('/api/v1/following')
      .set('Authorization', `Bearer ${donor.token}`)
      .send({ subjectType: FollowSubjectType.ORGANIZATION, subjectId: pendingOrgId })
      .expect(404);
  });

  it('FR-041: rejects a subject kind that is not followable', async () => {
    const donor = await makeDonor();
    await request(server())
      .post('/api/v1/following')
      .set('Authorization', `Bearer ${donor.token}`)
      .send({ subjectType: FollowSubjectType.DONOR, subjectId: randomUUID() })
      .expect(400);
  });

  it('FR-041: refuses an unauthenticated follow', async () => {
    await request(server())
      .post('/api/v1/following')
      .send({ subjectType: FollowSubjectType.ORGANIZATION, subjectId: verifiedOrgId })
      .expect(401);
  });
});
