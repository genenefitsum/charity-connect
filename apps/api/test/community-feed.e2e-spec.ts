import { randomUUID } from 'node:crypto';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import {
  FollowSubjectType,
  NeedType,
  PostState,
  PostType,
  VerificationState,
  Visibility,
} from '@prisma/client';
import { UserRole } from '@charity-connect/shared';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';

/**
 * End-to-end proof of the community feed (revised Chapter 3, FR-156). The whole feed shows the
 * posts of verified organizations, ordered by recency, to a guest, and never a post of an
 * unverified organization (I-1). A signed-in donor may read it narrowed to the organizations and
 * causes they follow: a post of a followed organization, or an impact report bound to a need in a
 * followed cause.
 */
describe('Community feed (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let jwt: JwtService;

  const marker = randomUUID().slice(0, 8);
  const userIds: string[] = [];
  const orgIds: string[] = [];
  const needIds: string[] = [];
  const postIds: string[] = [];
  let categoryId: number;
  let orgA: string;
  let orgB: string;
  let orgUnverified: string;
  let postA: string;
  let postB: string;
  let postUnverified: string;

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
    orgIds.push(id);
    return id;
  }

  async function makePost(
    orgId: string,
    type: PostType,
    body: string,
    needId?: string,
  ): Promise<string> {
    const id = randomUUID();
    await prisma.post.create({
      data: {
        id,
        organizationId: orgId,
        needId: needId ?? null,
        postType: type,
        body,
        visibility: Visibility.PUBLIC,
        state: PostState.PUBLISHED,
      },
    });
    postIds.push(id);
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
      data: { nameEn: `Health ${marker}`, nameAm: 'ጤና', iconKey: 'health', sortOrder: 93 },
    });
    categoryId = category.id;

    orgA = await makeOrg(VerificationState.VERIFIED);
    orgB = await makeOrg(VerificationState.VERIFIED);
    orgUnverified = await makeOrg(VerificationState.PENDING);

    // An impact report of org B bound to a need in the test category.
    const needB = randomUUID();
    await prisma.need.create({
      data: {
        id: needB,
        organizationId: orgB,
        categoryId,
        title: `Need B ${marker}`,
        description: 'For the impact report.',
        needType: NeedType.MONEY,
        targetAmount: 1000,
        state: 'FULFILLED',
      },
    });
    needIds.push(needB);

    postA = await makePost(orgA, PostType.PROGRESS_UPDATE, `Update A ${marker}`);
    postB = await makePost(orgB, PostType.IMPACT_REPORT, `Impact B ${marker}`, needB);
    postUnverified = await makePost(orgUnverified, PostType.PROGRESS_UPDATE, `Hidden ${marker}`);
  });

  afterAll(async () => {
    await prisma.follow.deleteMany({ where: { followerId: { in: userIds } } });
    await prisma.post.deleteMany({ where: { id: { in: postIds } } });
    await prisma.need.deleteMany({ where: { id: { in: needIds } } });
    await prisma.donorProfile.deleteMany({ where: { userId: { in: userIds } } });
    await prisma.user.deleteMany({ where: { id: { in: userIds } } });
    await prisma.organization.deleteMany({ where: { id: { in: orgIds } } });
    await prisma.category.deleteMany({ where: { id: categoryId } });
    await app.close();
  });

  const server = () => app.getHttpServer();
  const idsOf = (body: { data: Array<{ id: string }> }) => body.data.map((p) => p.id);

  it('FR-156: shows posts of verified organizations to a guest, never an unverified one', async () => {
    const res = await request(server()).get('/api/v1/community-feed?pageSize=50').expect(200);
    const ids = idsOf(res.body);
    expect(ids).toContain(postA);
    expect(ids).toContain(postB);
    expect(ids).not.toContain(postUnverified);
  });

  it('FR-156: narrows the feed to a followed organization', async () => {
    const donor = await makeDonor();
    await prisma.follow.create({
      data: { followerId: donor.id, subjectType: FollowSubjectType.ORGANIZATION, subjectId: orgA },
    });

    const res = await request(server())
      .get('/api/v1/community-feed/following?pageSize=50')
      .set('Authorization', `Bearer ${donor.token}`)
      .expect(200);
    const ids = idsOf(res.body);
    expect(ids).toContain(postA);
    expect(ids).not.toContain(postB);
  });

  it('FR-156: narrows the feed to a followed cause via the impact report it is bound to', async () => {
    const donor = await makeDonor();
    await prisma.follow.create({
      data: {
        followerId: donor.id,
        subjectType: FollowSubjectType.CATEGORY,
        subjectId: String(categoryId),
      },
    });

    const res = await request(server())
      .get('/api/v1/community-feed/following?pageSize=50')
      .set('Authorization', `Bearer ${donor.token}`)
      .expect(200);
    const ids = idsOf(res.body);
    expect(ids).toContain(postB);
    expect(ids).not.toContain(postA);
  });

  it('FR-156: refuses the followed feed to a visitor with no account', async () => {
    await request(server()).get('/api/v1/community-feed/following').expect(401);
  });
});
