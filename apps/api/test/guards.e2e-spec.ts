import { randomUUID } from 'node:crypto';
import { Controller, Get, INestApplication, Param, UseGuards } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { StaffRole, VerificationState } from '@prisma/client';
import { UserRole } from '@charity-connect/shared';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';
import { Roles } from '../src/common/auth/roles.decorator';
import { CheckOwnership } from '../src/common/auth/ownership.decorator';
import { OwnershipGuard } from '../src/common/auth/ownership.guard';

/** A route reachable only by an administrator — exercises the role level of §4.2.1.2. */
@Controller('test-admin')
class TestAdminController {
  @Get()
  @Roles(UserRole.ADMINISTRATOR)
  adminOnly(): { ok: true } {
    return { ok: true };
  }
}

/** A route acting on an organization-owned object — exercises OwnershipGuard (invariant I-5). */
@Controller('test-owned')
class TestOwnedController {
  @Get('org/:id')
  @UseGuards(OwnershipGuard)
  @CheckOwnership({ model: 'organization', owner: 'organization', field: 'id' })
  getOrg(@Param('id') id: string): { id: string } {
    return { id };
  }
}

/**
 * Proves the two authorisation guards by refusal (P2 exit criterion). A donor token is refused
 * on an administrator route; an organization member is refused on another organization's object;
 * an administrator passes both. The token identity is never trusted for ownership — the row is
 * re-read and compared (invariant I-5).
 */
describe('Guards (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let jwt: JwtService;

  let orgAId: string;
  let orgBId: string;
  let staffUserId: string;

  const sign = (sub: string, role: UserRole): string => jwt.sign({ sub, role, locale: 'am-ET' });

  beforeAll(async () => {
    const moduleRef: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
      controllers: [TestAdminController, TestOwnedController],
    }).compile();

    app = moduleRef.createNestApplication();
    app.setGlobalPrefix('api/v1');
    prisma = app.get(PrismaService);
    jwt = app.get(JwtService);
    await app.init();

    orgAId = randomUUID();
    orgBId = randomUUID();
    staffUserId = randomUUID();
    for (const [id, reg] of [
      [orgAId, `A-${randomUUID()}`],
      [orgBId, `B-${randomUUID()}`],
    ] as const) {
      await prisma.organization.create({
        data: {
          id,
          legalName: 'Org',
          registrationNumber: reg,
          region: 'Sidama',
          city: 'Hawassa',
          contactPhone: '+251911',
          verificationState: VerificationState.VERIFIED,
        },
      });
    }
    await prisma.user.create({
      data: {
        id: staffUserId,
        phoneNumber: `+2519${Math.floor(10000000 + Math.random() * 89999999)}`,
        passwordHash: 'x',
        displayName: 'Staff',
        role: UserRole.ORG_STAFF as never,
      },
    });
    await prisma.organizationStaff.create({
      data: {
        userId: staffUserId,
        organizationId: orgAId,
        staffRole: StaffRole.OWNER,
        invitedAt: new Date(),
        acceptedAt: new Date(),
      },
    });
  });

  afterAll(async () => {
    await prisma.organizationStaff.deleteMany({ where: { userId: staffUserId } });
    await prisma.user.deleteMany({ where: { id: staffUserId } });
    await prisma.organization.deleteMany({ where: { id: { in: [orgAId, orgBId] } } });
    await app.close();
  });

  const server = () => app.getHttpServer();

  it('FR-006: refuses a request with no token', async () => {
    await request(server()).get('/api/v1/test-admin').expect(401);
  });

  it('§4.2.1.2: refuses a donor token on an administrator route (RolesGuard)', async () => {
    await request(server())
      .get('/api/v1/test-admin')
      .set('Authorization', `Bearer ${sign(randomUUID(), UserRole.DONOR)}`)
      .expect(403);
  });

  it('§4.2.1.2: admits an administrator token on an administrator route', async () => {
    await request(server())
      .get('/api/v1/test-admin')
      .set('Authorization', `Bearer ${sign(randomUUID(), UserRole.ADMINISTRATOR)}`)
      .expect(200);
  });

  it("I-5: refuses an organization member on another organization's object", async () => {
    await request(server())
      .get(`/api/v1/test-owned/org/${orgBId}`)
      .set('Authorization', `Bearer ${sign(staffUserId, UserRole.ORG_STAFF)}`)
      .expect(403);
  });

  it("I-5: admits an organization member on their own organization's object", async () => {
    await request(server())
      .get(`/api/v1/test-owned/org/${orgAId}`)
      .set('Authorization', `Bearer ${sign(staffUserId, UserRole.ORG_STAFF)}`)
      .expect(200);
  });

  it('I-5: an administrator passes the ownership check', async () => {
    await request(server())
      .get(`/api/v1/test-owned/org/${orgBId}`)
      .set('Authorization', `Bearer ${sign(randomUUID(), UserRole.ADMINISTRATOR)}`)
      .expect(200);
  });
});
