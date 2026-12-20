import { randomUUID } from 'node:crypto';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { DonationState, DonationType, StaffRole, VerificationState } from '@prisma/client';
import { UserRole } from '@charity-connect/shared';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';
import { NeedsService } from '../src/modules/needs/needs.service';

/**
 * End-to-end proof of FM-06 (FR-056 to FR-064) and invariant I-1. A verified organization
 * publishes, amends, closes and archives needs; a PENDING or SUSPENDED organization cannot
 * publish at all; another organization cannot touch a need that is not its own; and a need with
 * a confirmed donation is refused deletion and archived instead.
 */
describe('Needs (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let jwt: JwtService;
  let needsService: NeedsService;

  let categoryId: number;
  const userIds: string[] = [];
  const orgIds: string[] = [];
  const needIds: string[] = [];

  interface Org {
    orgId: string;
    token: string;
    ownerId: string;
  }

  async function makeOrg(state: VerificationState): Promise<Org> {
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
        verificationState: state,
        verifiedUntil: state === VerificationState.VERIFIED ? new Date(Date.now() + 1e10) : null,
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
    return {
      orgId,
      ownerId,
      token: jwt.sign({ sub: ownerId, role: UserRole.ORG_STAFF, locale: 'am-ET' }),
    };
  }

  const moneyNeed = () => ({
    title: 'Winter blankets',
    description: 'Blankets for families before the cold season in Hawassa.',
    categoryId,
    needType: 'MONEY',
    targetAmount: 50000,
  });

  async function publish(org: Org): Promise<string> {
    const res = await request(app.getHttpServer())
      .post('/api/v1/needs')
      .set('Authorization', `Bearer ${org.token}`)
      .send(moneyNeed())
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
    needsService = app.get(NeedsService);
    await app.init();
    const category = await prisma.category.create({
      data: { nameEn: 'Relief', nameAm: 'እርዳታ', iconKey: 'relief', sortOrder: 99 },
    });
    categoryId = category.id;
  });

  afterAll(async () => {
    await prisma.donation.deleteMany({ where: { needId: { in: needIds } } });
    await prisma.need.deleteMany({ where: { id: { in: needIds } } });
    await prisma.auditLog.deleteMany({ where: { actorId: { in: userIds } } });
    await prisma.notification.deleteMany({ where: { recipientId: { in: userIds } } });
    await prisma.organization.deleteMany({ where: { id: { in: orgIds } } });
    await prisma.user.deleteMany({ where: { id: { in: userIds } } });
    await prisma.category.deleteMany({ where: { id: categoryId } });
    await app.close();
  });

  const server = () => app.getHttpServer();

  it('FR-056: a verified organization publishes an open need', async () => {
    const org = await makeOrg(VerificationState.VERIFIED);
    const res = await request(server())
      .post('/api/v1/needs')
      .set('Authorization', `Bearer ${org.token}`)
      .send(moneyNeed())
      .expect(201);
    expect(res.body.data.state).toBe('OPEN');
    needIds.push(res.body.data.id);
  });

  it('FR-057: an in-kind need requires at least one item', async () => {
    const org = await makeOrg(VerificationState.VERIFIED);
    await request(server())
      .post('/api/v1/needs')
      .set('Authorization', `Bearer ${org.token}`)
      .send({ ...moneyNeed(), needType: 'GOODS', targetAmount: undefined })
      .expect(400);
    const ok = await request(server())
      .post('/api/v1/needs')
      .set('Authorization', `Bearer ${org.token}`)
      .send({
        title: 'School supplies',
        description: 'Exercise books and pens for a primary school.',
        categoryId,
        needType: 'GOODS',
        items: [{ itemName: 'Exercise books', unit: 'carton', quantityRequested: 50 }],
      })
      .expect(201);
    expect(ok.body.data.items).toHaveLength(1);
    needIds.push(ok.body.data.id);
  });

  it('I-1/FR-026: a PENDING organization cannot publish a need', async () => {
    const org = await makeOrg(VerificationState.PENDING);
    await request(server())
      .post('/api/v1/needs')
      .set('Authorization', `Bearer ${org.token}`)
      .send(moneyNeed())
      .expect(403);
  });

  it('I-1/FR-026: a SUSPENDED organization cannot publish a need', async () => {
    const org = await makeOrg(VerificationState.SUSPENDED);
    await request(server())
      .post('/api/v1/needs')
      .set('Authorization', `Bearer ${org.token}`)
      .send(moneyNeed())
      .expect(403);
  });

  it('§4.2.1.2: a donor may not publish a need', async () => {
    const donorId = randomUUID();
    await prisma.user.create({
      data: {
        id: donorId,
        phoneNumber: `+2519${Math.floor(10000000 + Math.random() * 89999999)}`,
        passwordHash: 'x',
        displayName: 'D',
        role: UserRole.DONOR as never,
      },
    });
    userIds.push(donorId);
    await request(server())
      .post('/api/v1/needs')
      .set(
        'Authorization',
        `Bearer ${jwt.sign({ sub: donorId, role: UserRole.DONOR, locale: 'am-ET' })}`,
      )
      .send(moneyNeed())
      .expect(403);
  });

  it('FR-059: amends an open need and refuses amendment once closed', async () => {
    const org = await makeOrg(VerificationState.VERIFIED);
    const needId = await publish(org);
    await request(server())
      .patch(`/api/v1/needs/${needId}`)
      .set('Authorization', `Bearer ${org.token}`)
      .send({ title: 'Winter blankets (updated)' })
      .expect(200);
    const audit = await prisma.auditLog.findFirst({
      where: { action: 'need.amended', targetId: needId },
    });
    expect(audit).toBeTruthy();

    await request(server())
      .post(`/api/v1/needs/${needId}/close`)
      .set('Authorization', `Bearer ${org.token}`)
      .send({ reason: 'Funded elsewhere.' })
      .expect(200);
    await request(server())
      .patch(`/api/v1/needs/${needId}`)
      .set('Authorization', `Bearer ${org.token}`)
      .send({ title: 'too late' })
      .expect(409);
  });

  it('I-5: another organization cannot amend a need that is not its own', async () => {
    const owner = await makeOrg(VerificationState.VERIFIED);
    const other = await makeOrg(VerificationState.VERIFIED);
    const needId = await publish(owner);
    await request(server())
      .patch(`/api/v1/needs/${needId}`)
      .set('Authorization', `Bearer ${other.token}`)
      .send({ title: 'hijack' })
      .expect(403);
  });

  it('FR-064: a need with a confirmed donation is refused deletion and archived instead', async () => {
    const org = await makeOrg(VerificationState.VERIFIED);
    const needId = await publish(org);

    const donorId = randomUUID();
    await prisma.user.create({
      data: {
        id: donorId,
        phoneNumber: `+2519${Math.floor(10000000 + Math.random() * 89999999)}`,
        passwordHash: 'x',
        displayName: 'D',
        role: UserRole.DONOR as never,
      },
    });
    await prisma.donorProfile.create({ data: { userId: donorId } });
    userIds.push(donorId);
    await prisma.donation.create({
      data: {
        donorId,
        needId,
        organizationId: org.orgId,
        donationType: DonationType.MONEY,
        state: DonationState.CONFIRMED,
      },
    });

    await request(server())
      .delete(`/api/v1/needs/${needId}`)
      .set('Authorization', `Bearer ${org.token}`)
      .expect(409);
    const archived = await request(server())
      .post(`/api/v1/needs/${needId}/archive`)
      .set('Authorization', `Bearer ${org.token}`)
      .expect(200);
    expect(archived.body.data.state).toBe('ARCHIVED');
  });

  it('FR-061: an overdue open need is expired by the scheduled routine', async () => {
    const org = await makeOrg(VerificationState.VERIFIED);
    const needId = await publish(org);
    await prisma.need.update({
      where: { id: needId },
      data: { deadline: new Date(Date.now() - 86_400_000) },
    });

    await needsService.expireOverdue();

    const after = await prisma.need.findUnique({ where: { id: needId } });
    expect(after?.state).toBe('EXPIRED');
  });

  it('FR-001: a single need is readable without an account', async () => {
    const org = await makeOrg(VerificationState.VERIFIED);
    const needId = await publish(org);
    const res = await request(server()).get(`/api/v1/needs/${needId}`).expect(200);
    expect(res.body.data.id).toBe(needId);
  });
});
