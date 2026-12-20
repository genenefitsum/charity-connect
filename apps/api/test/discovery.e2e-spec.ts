import { randomUUID } from 'node:crypto';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { NeedType, VerificationState } from '@prisma/client';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';

/**
 * End-to-end proof of FM-04 (FR-037 to FR-043). Discovery is public (FR-001): a guest lists only
 * verified organizations and their open needs, searches and filters them, sees the confirmed
 * progress of each (FR-042), and a search that returns nothing is recorded anonymously (FR-043).
 */
describe('Discovery (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let categoryId: number;
  const orgIds: string[] = [];
  const needIds: string[] = [];
  const marker = randomUUID().slice(0, 8);

  async function makeOrg(state: VerificationState): Promise<string> {
    const orgId = randomUUID();
    await prisma.organization.create({
      data: {
        id: orgId,
        legalName: `Org ${marker}`,
        registrationNumber: `REG-${randomUUID().slice(0, 8)}`,
        region: 'Sidama',
        city: 'Hawassa',
        contactPhone: '+251911',
        verificationState: state,
        verifiedUntil: state === VerificationState.VERIFIED ? new Date(Date.now() + 1e10) : null,
      },
    });
    orgIds.push(orgId);
    return orgId;
  }

  async function makeNeed(
    orgId: string,
    title: string,
    target: number,
    confirmed: number,
  ): Promise<string> {
    const needId = randomUUID();
    await prisma.need.create({
      data: {
        id: needId,
        organizationId: orgId,
        categoryId,
        title,
        description: 'A need for the people of Hawassa.',
        needType: NeedType.MONEY,
        targetAmount: target,
        confirmedAmount: confirmed,
        state: 'OPEN',
      },
    });
    needIds.push(needId);
    return needId;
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
    await app.init();
    const category = await prisma.category.create({
      data: { nameEn: 'Relief', nameAm: 'እርዳታ', iconKey: 'relief', sortOrder: 97 },
    });
    categoryId = category.id;
  });

  afterAll(async () => {
    await prisma.need.deleteMany({ where: { id: { in: needIds } } });
    await prisma.organization.deleteMany({ where: { id: { in: orgIds } } });
    await prisma.category.deleteMany({ where: { id: categoryId } });
    await app.close();
  });

  const server = () => app.getHttpServer();

  it('FR-037: lists only verified organizations and their open needs, to a guest', async () => {
    const verified = await makeOrg(VerificationState.VERIFIED);
    const pending = await makeOrg(VerificationState.PENDING);
    const openNeed = await makeNeed(verified, `Blankets ${marker}`, 1000, 0);
    const hiddenNeed = await makeNeed(pending, `Hidden ${marker}`, 1000, 0);

    const res = await request(server()).get('/api/v1/discovery/needs?pageSize=50').expect(200);
    const ids = res.body.data.map((n: { need: { id: string } }) => n.need.id);
    expect(ids).toContain(openNeed);
    expect(ids).not.toContain(hiddenNeed);
  });

  it('FR-042: states the confirmed progress and remaining amount of a need', async () => {
    const org = await makeOrg(VerificationState.VERIFIED);
    const needId = await makeNeed(org, `Progress ${marker}`, 1000, 400);
    const res = await request(server())
      .get(`/api/v1/discovery/needs?q=Progress ${marker}`)
      .expect(200);
    const row = res.body.data.find((n: { need: { id: string } }) => n.need.id === needId);
    expect(row.confirmedAmount).toBe('400');
    expect(row.remainingAmount).toBe('600');
  });

  it('FR-038: free-text search matches a title and records a zero-result search (FR-043)', async () => {
    const org = await makeOrg(VerificationState.VERIFIED);
    await makeNeed(org, `Wheelchairs ${marker}`, 500, 0);
    const hit = await request(server())
      .get(`/api/v1/discovery/needs?q=Wheelchairs ${marker}`)
      .expect(200);
    expect(hit.body.data.length).toBeGreaterThan(0);

    const miss = await request(server())
      .get(`/api/v1/discovery/needs?q=zzz-no-such-need-${marker}`)
      .expect(200);
    expect(miss.body.data).toHaveLength(0);
    const logged = await prisma.auditLog.findFirst({
      where: { action: 'search.no_result', actorId: null },
      orderBy: { id: 'desc' },
    });
    expect(logged).toBeTruthy();
  });

  it('FR-041: opens a verified organization profile but not a pending one', async () => {
    const verified = await makeOrg(VerificationState.VERIFIED);
    await makeNeed(verified, `Profile need ${marker}`, 1000, 0);
    const pending = await makeOrg(VerificationState.PENDING);

    const ok = await request(server())
      .get(`/api/v1/discovery/organizations/${verified}`)
      .expect(200);
    expect(ok.body.data.needs.length).toBeGreaterThan(0);
    await request(server()).get(`/api/v1/discovery/organizations/${pending}`).expect(404);
  });
});
