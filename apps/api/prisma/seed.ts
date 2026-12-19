/**
 * Idempotent development seed.
 *
 * Rich enough that nobody hand-builds data (P1 exit criterion): the full category
 * list, one administrator, three organizations (one VERIFIED, one PENDING with
 * documents, one SUSPENDED), one of each settlement mode, five donors, six needs
 * across states, donations in every state of Figure 4.3, two volunteer opportunities
 * with applications and logged hours, and a few posts.
 *
 * Idempotent by construction: every row is upserted on a deterministic identifier, so
 * `prisma db seed` may be run any number of times. Derived columns (Table 4.41) are set
 * to agree with the confirmed rows the seed creates, so a fresh database already
 * satisfies invariants I-2 and I-11.
 *
 * ADMIN_PHONE and ADMIN_PASSWORD are read from the environment; every other password is
 * the shared development pass phrase below. None of this data is for production.
 */
import { createHash } from 'node:crypto';
import {
  AccountStatus,
  ApplicationState,
  ChannelType,
  DocumentReviewState,
  DocumentType,
  DonationState,
  DonationType,
  HandoverMethod,
  HourLogState,
  NeedState,
  NeedType,
  OpportunityState,
  PostType,
  PrismaClient,
  SettlementMode,
  StaffRole,
  UserRole,
  VerificationState,
  Visibility,
} from '@prisma/client';
import * as argon2 from 'argon2';

const prisma = new PrismaClient();

/** Deterministic, UUID-shaped CHAR(36) id derived from a stable label. */
function uid(label: string): string {
  const h = createHash('md5').update(label).digest('hex');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20, 32)}`;
}

// The shared pass phrase for every seeded non-admin account. Read from the environment so no
// credential literal is committed; the default is a placeholder, not a usable secret.
const DEV_PASSWORD = process.env.SEED_PASSWORD ?? 'change-me-seed-password';
const day = 24 * 60 * 60 * 1000;
const now = Date.now();
const future = (days: number) => new Date(now + days * day);
const past = (days: number) => new Date(now - days * day);

async function main(): Promise<void> {
  const adminPhone = process.env.ADMIN_PHONE;
  const adminPassword = process.env.ADMIN_PASSWORD;
  if (!adminPhone || !adminPassword) {
    throw new Error('ADMIN_PHONE and ADMIN_PASSWORD must be set to seed the administrator.');
  }

  const devHash = await argon2.hash(DEV_PASSWORD, { type: argon2.argon2id });
  const adminHash = await argon2.hash(adminPassword, { type: argon2.argon2id });

  // --- Administrator --------------------------------------------------------
  const admin = await prisma.user.upsert({
    where: { phoneNumber: adminPhone },
    update: { passwordHash: adminHash, role: UserRole.ADMINISTRATOR, status: AccountStatus.ACTIVE },
    create: {
      id: uid('user:admin'),
      phoneNumber: adminPhone,
      email: 'admin@charityconnect.et',
      displayName: 'Administrator',
      passwordHash: adminHash,
      role: UserRole.ADMINISTRATOR,
      phoneVerifiedAt: past(90),
    },
  });

  // --- Categories -----------------------------------------------------------
  // Seed data: the specification does not fix a category vocabulary. A representative
  // bilingual set of Ethiopian charitable causes.
  const categories = [
    { id: 1, nameEn: 'Health', nameAm: 'ጤና', iconKey: 'health' },
    { id: 2, nameEn: 'Education', nameAm: 'ትምህርት', iconKey: 'education' },
    { id: 3, nameEn: 'Food security', nameAm: 'የምግብ ዋስትና', iconKey: 'food' },
    { id: 4, nameEn: 'Water and sanitation', nameAm: 'ውሃና ንጽህና', iconKey: 'water' },
    { id: 5, nameEn: 'Emergency relief', nameAm: 'የአደጋ ጊዜ እርዳታ', iconKey: 'emergency' },
    { id: 6, nameEn: 'Children and orphans', nameAm: 'ህጻናትና ወላጅ አልባ', iconKey: 'children' },
    { id: 7, nameEn: 'Women empowerment', nameAm: 'የሴቶች ተሳትፎ', iconKey: 'women' },
    { id: 8, nameEn: 'Elderly and disability', nameAm: 'አረጋውያንና አካል ጉዳተኞች', iconKey: 'elderly' },
  ];
  for (const [i, c] of categories.entries()) {
    await prisma.category.upsert({
      where: { id: c.id },
      update: { nameEn: c.nameEn, nameAm: c.nameAm, iconKey: c.iconKey, sortOrder: i + 1 },
      create: { ...c, sortOrder: i + 1 },
    });
  }

  // --- Organizations, their owners and settlement profiles ------------------
  type OrgSpec = {
    key: string;
    legalName: string;
    tradeName: string;
    region: string;
    city: string;
    reg: string;
    state: VerificationState;
    verifiedUntil: Date | null;
    suspensionReason: string | null;
    mode: SettlementMode;
  };
  const orgSpecs: OrgSpec[] = [
    {
      key: 'verified',
      legalName: 'Rehoboth Charitable Organization',
      tradeName: 'Rehoboth',
      region: 'Sidama',
      city: 'Hawassa',
      reg: 'RH-0001',
      state: VerificationState.VERIFIED,
      verifiedUntil: future(300),
      suspensionReason: null,
      mode: SettlementMode.RECORDED,
    },
    {
      key: 'pending',
      legalName: 'Netsanet Community Support',
      tradeName: 'Netsanet',
      region: 'Sidama',
      city: 'Hawassa',
      reg: 'NS-0002',
      state: VerificationState.PENDING,
      verifiedUntil: null,
      suspensionReason: null,
      mode: SettlementMode.DIRECT,
    },
    {
      key: 'suspended',
      legalName: 'Former Hope Association',
      tradeName: 'Hope',
      region: 'Oromia',
      city: 'Adama',
      reg: 'SP-0003',
      state: VerificationState.SUSPENDED,
      verifiedUntil: null,
      suspensionReason: 'Documents lapsed and were not renewed within the window.',
      mode: SettlementMode.NON_MONETARY,
    },
  ];

  const orgIds: Record<string, string> = {};
  for (const spec of orgSpecs) {
    const orgId = uid(`org:${spec.key}`);
    orgIds[spec.key] = orgId;
    await prisma.organization.upsert({
      where: { id: orgId },
      update: {
        verificationState: spec.state,
        verifiedUntil: spec.verifiedUntil,
        suspensionReason: spec.suspensionReason,
      },
      create: {
        id: orgId,
        legalName: spec.legalName,
        tradeName: spec.tradeName,
        registrationNumber: spec.reg,
        tin: `000${spec.reg}`,
        region: spec.region,
        city: spec.city,
        about: `${spec.tradeName} serves communities in ${spec.city}.`,
        contactPhone: '+251911000000',
        verificationState: spec.state,
        verifiedUntil: spec.verifiedUntil,
        suspensionReason: spec.suspensionReason,
      },
    });

    // Owner account and staff membership.
    const ownerId = uid(`user:owner:${spec.key}`);
    await prisma.user.upsert({
      where: { phoneNumber: `+2519220000${spec.reg.slice(-1)}` },
      update: {},
      create: {
        id: ownerId,
        phoneNumber: `+2519220000${spec.reg.slice(-1)}`,
        email: `owner.${spec.key}@example.et`,
        displayName: `${spec.tradeName} Owner`,
        passwordHash: devHash,
        role: UserRole.ORG_STAFF,
        phoneVerifiedAt: past(60),
      },
    });
    await prisma.organizationStaff.upsert({
      where: { userId: ownerId },
      update: {},
      create: {
        id: uid(`staff:${spec.key}`),
        userId: ownerId,
        organizationId: orgId,
        staffRole: StaffRole.OWNER,
        invitedAt: past(60),
        acceptedAt: past(59),
      },
    });

    // Settlement profile, one of each mode across the three organizations.
    const profileId = uid(`settlement:${spec.key}`);
    await prisma.settlementProfile.upsert({
      where: { organizationId: orgId },
      update: { mode: spec.mode },
      create: {
        id: profileId,
        organizationId: orgId,
        mode: spec.mode,
        providerAccountReference: spec.mode === SettlementMode.DIRECT ? `acct_${spec.key}` : null,
        followUpWindowDays: 14,
      },
    });
    if (spec.mode === SettlementMode.RECORDED) {
      for (const [idx, ch] of [ChannelType.BANK, ChannelType.MOBILE_WALLET].entries()) {
        await prisma.settlementChannel.upsert({
          where: { id: uid(`channel:${spec.key}:${idx}`) },
          update: {},
          create: {
            id: uid(`channel:${spec.key}:${idx}`),
            settlementProfileId: profileId,
            channelType: ch,
            accountName: spec.legalName,
            accountNumberMasked: `****${1000 + idx}`,
            instructions:
              ch === ChannelType.BANK
                ? 'Commercial Bank of Ethiopia, Hawassa branch.'
                : 'Telebirr wallet.',
          },
        });
      }
    }
  }

  // Verification documents for the PENDING organization (four, awaiting review).
  const pendingOrgId = orgIds.pending;
  for (const [idx, dt] of [
    DocumentType.LICENCE,
    DocumentType.TIN_CERTIFICATE,
    DocumentType.BYLAW,
    DocumentType.RENEWAL,
  ].entries()) {
    await prisma.verificationDocument.upsert({
      where: { id: uid(`doc:pending:${idx}`) },
      update: {},
      create: {
        id: uid(`doc:pending:${idx}`),
        organizationId: pendingOrgId,
        documentType: dt,
        filePath: `protected/${pendingOrgId}/${dt}.pdf`,
        issuedOn: past(400),
        expiresOn: future(400),
        reviewState: DocumentReviewState.AWAITING_REVIEW,
      },
    });
  }

  // --- Donors ---------------------------------------------------------------
  const donorIds: string[] = [];
  for (let i = 1; i <= 5; i++) {
    const donorId = uid(`user:donor:${i}`);
    donorIds.push(donorId);
    await prisma.user.upsert({
      where: { phoneNumber: `+25193300000${i}` },
      update: {},
      create: {
        id: donorId,
        phoneNumber: `+25193300000${i}`,
        email: i === 1 ? 'donor1@example.et' : null,
        displayName: `Donor ${i}`,
        passwordHash: devHash,
        role: UserRole.DONOR,
        phoneVerifiedAt: past(30),
      },
    });
    await prisma.donorProfile.upsert({
      where: { userId: donorId },
      update: {},
      create: {
        userId: donorId,
        city: 'Hawassa',
        anonymousByDefault: i === 5,
        preferredCategories: [1, 2, 6],
      },
    });
  }

  // --- Needs across states (all published by the VERIFIED organization) -----
  const verifiedOrgId = orgIds.verified;
  type NeedSpec = {
    key: string;
    title: string;
    categoryId: number;
    needType: NeedType;
    target: number | null;
    state: NeedState;
    closedReason?: string;
    deadline?: Date;
  };
  const needSpecs: NeedSpec[] = [
    {
      key: 'open-money',
      title: 'Winter blankets fund',
      categoryId: 5,
      needType: NeedType.MONEY,
      target: 100000,
      state: NeedState.OPEN,
    },
    {
      key: 'open-goods',
      title: 'School supplies drive',
      categoryId: 2,
      needType: NeedType.GOODS,
      target: null,
      state: NeedState.OPEN,
    },
    {
      key: 'both',
      title: 'Clinic equipment and funds',
      categoryId: 1,
      needType: NeedType.BOTH,
      target: 50000,
      state: NeedState.OPEN,
    },
    {
      key: 'fulfilled',
      title: 'Clean water pump',
      categoryId: 4,
      needType: NeedType.MONEY,
      target: 20000,
      state: NeedState.FULFILLED,
    },
    {
      key: 'expired',
      title: 'Emergency flood relief',
      categoryId: 5,
      needType: NeedType.MONEY,
      target: 80000,
      state: NeedState.EXPIRED,
      deadline: past(5),
    },
    {
      key: 'closed',
      title: 'Orphanage roof repair',
      categoryId: 6,
      needType: NeedType.MONEY,
      target: 60000,
      state: NeedState.CLOSED,
      closedReason: 'Funded off-platform by a partner.',
    },
  ];
  const needIds: Record<string, string> = {};
  for (const n of needSpecs) {
    const needId = uid(`need:${n.key}`);
    needIds[n.key] = needId;
    await prisma.need.upsert({
      where: { id: needId },
      update: { state: n.state },
      create: {
        id: needId,
        organizationId: verifiedOrgId,
        categoryId: n.categoryId,
        title: n.title,
        description: `${n.title} — published by Rehoboth for the people of Hawassa.`,
        needType: n.needType,
        targetAmount: n.target,
        currency: 'ETB',
        deadline: n.deadline ?? null,
        state: n.state,
        closedReason: n.closedReason ?? null,
        publishedAt: past(20),
      },
    });
  }

  // Need items for the goods drive.
  for (const [idx, item] of [
    { itemName: 'Exercise books', unit: 'carton', qty: 50 },
    { itemName: 'Pens', unit: 'box', qty: 100 },
  ].entries()) {
    await prisma.needItem.upsert({
      where: { id: uid(`needitem:${idx}`) },
      update: {},
      create: {
        id: uid(`needitem:${idx}`),
        needId: needIds['open-goods'],
        itemName: item.itemName,
        unit: item.unit,
        quantityRequested: item.qty,
      },
    });
  }

  // --- Donations in every state of Figure 4.3 -------------------------------
  // Money donations to the open-money need, one per state. Only the CONFIRMED one
  // moves progress (invariant I-2); the derived totals below agree with it.
  const CONFIRMED_AMOUNT = 5000;
  const moneyStates: DonationState[] = [
    DonationState.INITIATED,
    DonationState.PENDING_CONFIRMATION,
    DonationState.CONFIRMED,
    DonationState.UNCONFIRMED,
    DonationState.DISPUTED,
    DonationState.CANCELLED,
    DonationState.FAILED,
  ];
  for (const [idx, state] of moneyStates.entries()) {
    const donationId = uid(`donation:money:${state}`);
    const donorId = donorIds[idx % donorIds.length];
    const confirmed = state === DonationState.CONFIRMED;
    await prisma.donation.upsert({
      where: { id: donationId },
      update: { state },
      create: {
        id: donationId,
        donorId,
        needId: needIds['open-money'],
        organizationId: verifiedOrgId,
        donationType: DonationType.MONEY,
        state,
        isAnonymous: false,
        confirmedBy: confirmed ? uid('user:owner:verified') : null,
        confirmedAt: confirmed ? past(2) : null,
        createdAt: past(10 - idx),
      },
    });
    await prisma.monetaryDetail.upsert({
      where: { donationId },
      update: {},
      create: {
        donationId,
        amount: confirmed ? CONFIRMED_AMOUNT : 2500,
        currency: 'ETB',
        settlementMode: SettlementMode.RECORDED,
        channelType: ChannelType.BANK,
        donorReference: `REF-${idx}${state}`.slice(0, 20),
      },
    });
    if (confirmed) {
      await prisma.receipt.upsert({
        where: { donationId },
        update: {},
        create: {
          id: uid(`receipt:${donationId}`),
          donationId,
          serialNumber: 'RCPT-2027-000001',
          issuedAt: past(2),
          documentPath: `protected/receipts/${donationId}.pdf`,
        },
      });
    }
  }

  // A goods donation (pending confirmation) with pledge lines against the goods need.
  const goodsDonationId = uid('donation:goods:pending');
  await prisma.donation.upsert({
    where: { id: goodsDonationId },
    update: {},
    create: {
      id: goodsDonationId,
      donorId: donorIds[0],
      needId: needIds['open-goods'],
      organizationId: verifiedOrgId,
      donationType: DonationType.GOODS,
      state: DonationState.PENDING_CONFIRMATION,
      createdAt: past(3),
    },
  });
  await prisma.pledgeLine.upsert({
    where: { id: uid('pledge:0') },
    update: {},
    create: {
      id: uid('pledge:0'),
      donationId: goodsDonationId,
      needItemId: uid('needitem:0'),
      itemName: 'Exercise books',
      unit: 'carton',
      quantityPledged: 10,
      handoverMethod: HandoverMethod.DROP_OFF,
      scheduledOn: future(3),
    },
  });

  // Derived columns (Table 4.41) set to agree with the single confirmed donation.
  await prisma.need.update({
    where: { id: needIds['open-money'] },
    data: { confirmedAmount: CONFIRMED_AMOUNT },
  });
  await prisma.donorProfile.update({
    where: { userId: donorIds[moneyStates.indexOf(DonationState.CONFIRMED) % donorIds.length] },
    data: { totalConfirmedAmount: CONFIRMED_AMOUNT },
  });

  // --- Volunteering ---------------------------------------------------------
  const oppIds: string[] = [];
  for (const [idx, opp] of [
    { title: 'Weekend tutoring', categoryId: 2, places: 10 },
    { title: 'Food distribution', categoryId: 3, places: 20 },
  ].entries()) {
    const oppId = uid(`opp:${idx}`);
    oppIds.push(oppId);
    await prisma.volunteerOpportunity.upsert({
      where: { id: oppId },
      update: {},
      create: {
        id: oppId,
        organizationId: verifiedOrgId,
        categoryId: opp.categoryId,
        title: opp.title,
        description: `${opp.title} with Rehoboth in Hawassa.`,
        location: 'Hawassa',
        placesAvailable: opp.places,
        placesFilled: idx === 0 ? 1 : 0,
        startsOn: future(7),
        state: OpportunityState.OPEN,
      },
    });
  }

  // One accepted application with a logged and a confirmed hour log.
  const appId = uid('app:0');
  await prisma.volunteerApplication.upsert({
    where: { id: appId },
    update: {},
    create: {
      id: appId,
      opportunityId: oppIds[0],
      volunteerId: donorIds[1],
      message: 'Available on weekends.',
      state: ApplicationState.ACCEPTED,
      decidedBy: uid('user:owner:verified'),
      decidedAt: past(4),
      createdAt: past(6),
    },
  });
  await prisma.volunteerHourLog.upsert({
    where: { id: uid('hourlog:0') },
    update: {},
    create: {
      id: uid('hourlog:0'),
      applicationId: appId,
      sessionDate: past(1),
      hours: 4,
      activityNote: 'Tutored grade 5 mathematics.',
      state: HourLogState.CONFIRMED,
      confirmedBy: uid('user:owner:verified'),
      confirmedAt: past(1),
    },
  });
  await prisma.volunteerHourLog.upsert({
    where: { id: uid('hourlog:1') },
    update: {},
    create: {
      id: uid('hourlog:1'),
      applicationId: appId,
      sessionDate: new Date(now),
      hours: 3,
      activityNote: 'Awaiting confirmation.',
      state: HourLogState.LOGGED,
    },
  });

  // --- Posts ----------------------------------------------------------------
  await prisma.post.upsert({
    where: { id: uid('post:0') },
    update: {},
    create: {
      id: uid('post:0'),
      organizationId: verifiedOrgId,
      postType: PostType.PROGRESS_UPDATE,
      body: 'We have begun distributing blankets ahead of the cold season.',
      visibility: Visibility.PUBLIC,
      publishedAt: past(2),
    },
  });
  await prisma.post.upsert({
    where: { id: uid('post:1') },
    update: {},
    create: {
      id: uid('post:1'),
      organizationId: verifiedOrgId,
      needId: needIds['fulfilled'],
      postType: PostType.IMPACT_REPORT,
      body: 'The water pump is installed and serving 300 households.',
      amountApplied: 20000,
      beneficiariesReached: 300,
      visibility: Visibility.PUBLIC,
      publishedAt: past(1),
    },
  });

  // --- Notification preferences (one per account) ---------------------------
  for (const userId of [admin.id, ...donorIds]) {
    await prisma.notificationPreference.upsert({
      where: { userId },
      update: {},
      create: {
        userId,
        channelSettings: { donation_confirmed: ['in_app', 'email'], need_published: ['in_app'] },
        digestFrequency: 'WEEKLY',
      },
    });
  }

  console.log('Seed complete:');
  console.log(`  administrator: ${admin.phoneNumber}`);
  console.log(`  organizations: ${Object.keys(orgIds).length} (verified, pending, suspended)`);
  console.log(
    `  donors: ${donorIds.length}, needs: ${needSpecs.length}, donation states: ${moneyStates.length}`,
  );
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
