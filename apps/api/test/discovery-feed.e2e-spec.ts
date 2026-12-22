import { randomUUID } from 'node:crypto';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import {
  FollowSubjectType,
  NeedType,
  OpportunityState,
  PostState,
  PostType,
  VerificationState,
  Visibility,
} from '@prisma/client';
import { UserRole } from '@charity-connect/shared';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';

/**
 * End-to-end proof of the personalised feed (revised Chapter 3, FR-040). A signed-in donor is
 * shown the new needs, new volunteer opportunities and new impact reports of the organizations
 * and the causes they follow, and nothing from a subject they do not follow. A donor who follows
 * nothing is shown an empty feed, and the feed is refused to a visitor with no account.
 */
describe('Discovery personalised feed (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let jwt: JwtService;

  const marker = randomUUID().slice(0, 8);
  const userIds: string[] = [];
  const orgIds: string[] = [];
  const needIds: string[] = [];
  const postIds: string[] = [];
  const opportunityIds: string[] = [];
  let followedCategoryId: number;
  let otherCategoryId: number;
  let followedOrgId: string;
  let categoryOrgId: string;
  let unfollowedOrgId: string;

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

  async function makeOrg(): Promise<string> {
    const id = randomUUID();
    await prisma.organization.create({
      data: {
        id,
        legalName: `Org ${marker}`,
        registrationNumber: `REG-${randomUUID().slice(0, 8)}`,
        region: 'Sidama',
        city: 'Hawassa',
        contactPhone: '+251911',
        verificationState: VerificationState.VERIFIED,
        verifiedUntil: new Date(Date.now() + 1e10),
      },
    });
    orgIds.push(id);
    return id;
  }

  async function makeNeed(orgId: string, categoryId: number, title: string): Promise<string> {
    const id = randomUUID();
    await prisma.need.create({
      data: {
        id,
        organizationId: orgId,
        categoryId,
        title,
        description: 'A need in the feed.',
        needType: NeedType.MONEY,
        targetAmount: 1000,
        state: 'OPEN',
      },
    });
    needIds.push(id);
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

    const followedCategory = await prisma.category.create({
      data: { nameEn: `Water ${marker}`, nameAm: 'ውሃ', iconKey: 'water', sortOrder: 94 },
    });
    const otherCategory = await prisma.category.create({
      data: { nameEn: `Other ${marker}`, nameAm: 'ሌላ', iconKey: 'other', sortOrder: 95 },
    });
    followedCategoryId = followedCategory.id;
    otherCategoryId = otherCategory.id;

    followedOrgId = await makeOrg();
    categoryOrgId = await makeOrg();
    unfollowedOrgId = await makeOrg();

    // A need of the followed organization (reached by the organization follow).
    await makeNeed(followedOrgId, otherCategoryId, `Org-need ${marker}`);
    // A need of another organization but in the followed cause (reached by the category follow).
    await makeNeed(categoryOrgId, followedCategoryId, `Cause-need ${marker}`);
    // A need of neither a followed organization nor a followed cause (must not appear).
    await makeNeed(unfollowedOrgId, otherCategoryId, `Hidden-need ${marker}`);

    // An impact report published by the followed organization.
    const postId = randomUUID();
    await prisma.post.create({
      data: {
        id: postId,
        organizationId: followedOrgId,
        postType: PostType.IMPACT_REPORT,
        body: `Impact ${marker}`,
        visibility: Visibility.PUBLIC,
        state: PostState.PUBLISHED,
      },
    });
    postIds.push(postId);

    // An open volunteer opportunity of the followed organization.
    const oppId = randomUUID();
    await prisma.volunteerOpportunity.create({
      data: {
        id: oppId,
        organizationId: followedOrgId,
        categoryId: otherCategoryId,
        title: `Opportunity ${marker}`,
        description: 'Help in the feed.',
        location: 'Hawassa',
        placesAvailable: 5,
        startsOn: new Date(Date.now() + 1e9),
        state: OpportunityState.OPEN,
      },
    });
    opportunityIds.push(oppId);
  });

  afterAll(async () => {
    await prisma.follow.deleteMany({ where: { followerId: { in: userIds } } });
    await prisma.volunteerOpportunity.deleteMany({ where: { id: { in: opportunityIds } } });
    await prisma.post.deleteMany({ where: { id: { in: postIds } } });
    await prisma.need.deleteMany({ where: { id: { in: needIds } } });
    await prisma.donorProfile.deleteMany({ where: { userId: { in: userIds } } });
    await prisma.user.deleteMany({ where: { id: { in: userIds } } });
    await prisma.organization.deleteMany({ where: { id: { in: orgIds } } });
    await prisma.category.deleteMany({
      where: { id: { in: [followedCategoryId, otherCategoryId] } },
    });
    await app.close();
  });

  const server = () => app.getHttpServer();

  it('FR-040: assembles needs, opportunities and impact reports from followed subjects', async () => {
    const donor = await makeDonor();
    await prisma.follow.createMany({
      data: [
        {
          followerId: donor.id,
          subjectType: FollowSubjectType.ORGANIZATION,
          subjectId: followedOrgId,
        },
        {
          followerId: donor.id,
          subjectType: FollowSubjectType.CATEGORY,
          subjectId: String(followedCategoryId),
        },
      ],
    });

    const res = await request(server())
      .get('/api/v1/discovery/feed?pageSize=50')
      .set('Authorization', `Bearer ${donor.token}`)
      .expect(200);

    const items = res.body.data as Array<{
      type: string;
      need?: { need: { id: string; title: string } };
      opportunity?: { id: string };
      impactReport?: { id: string };
    }>;

    const needTitles = items.filter((i) => i.type === 'NEED').map((i) => i.need!.need.title);
    expect(needTitles).toContain(`Org-need ${marker}`);
    expect(needTitles).toContain(`Cause-need ${marker}`);
    expect(needTitles).not.toContain(`Hidden-need ${marker}`);

    expect(items.some((i) => i.type === 'OPPORTUNITY')).toBe(true);
    expect(items.some((i) => i.type === 'IMPACT_REPORT')).toBe(true);
  });

  it('FR-040: a donor who follows nothing is shown an empty feed', async () => {
    const donor = await makeDonor();
    const res = await request(server())
      .get('/api/v1/discovery/feed')
      .set('Authorization', `Bearer ${donor.token}`)
      .expect(200);
    expect(res.body.data).toHaveLength(0);
  });

  it('FR-040: refuses the feed to a visitor with no account', async () => {
    await request(server()).get('/api/v1/discovery/feed').expect(401);
  });
});
