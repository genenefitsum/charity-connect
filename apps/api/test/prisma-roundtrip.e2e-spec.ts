import { randomUUID } from 'node:crypto';
import {
  ApplicationState,
  ChannelType,
  DocumentReviewState,
  DocumentType,
  DonationState,
  DonationType,
  FollowSubjectType,
  HandoverMethod,
  HourLogState,
  ModerationTargetType,
  NeedType,
  NotificationChannel,
  NotificationKind,
  OpportunityState,
  PostType,
  PrismaClient,
  ReportReason,
  SettlementMode,
  ShareSubjectType,
  StaffRole,
  UserRole,
  VerificationState,
  Visibility,
} from '@prisma/client';

/**
 * P1 exit criterion: prove that every one of the 32 tables accepts a write and returns a
 * read. The whole graph is built inside a single interactive transaction which is then
 * rolled back by throwing a sentinel, so the test leaves the database exactly as it found
 * it and can run on every CI build against the clean MySQL service container.
 */
describe('Prisma schema round-trip (all 32 tables)', () => {
  const prisma = new PrismaClient();

  afterAll(async () => {
    await prisma.$disconnect();
  });

  class Rollback extends Error {}

  it('P1: writes and reads one row in every table', async () => {
    const verified: string[] = [];
    const u = () => randomUUID();

    try {
      await prisma.$transaction(
        async (tx) => {
          // --- Group 1: accounts and organizations ---
          const donorUserId = u();
          const ownerUserId = u();
          const adminUserId = u();
          const phone = () => `+2519${Math.floor(100000000 + Math.random() * 899999999)}`;
          for (const [id, role] of [
            [donorUserId, UserRole.DONOR],
            [ownerUserId, UserRole.ORG_STAFF],
            [adminUserId, UserRole.ADMINISTRATOR],
          ] as const) {
            await tx.user.create({
              data: { id, phoneNumber: phone(), passwordHash: 'x', displayName: 'T', role },
            });
          }
          expect(await tx.user.findUnique({ where: { id: donorUserId } })).toBeTruthy();
          verified.push('users');

          await tx.donorProfile.create({ data: { userId: donorUserId } });
          expect(await tx.donorProfile.findUnique({ where: { userId: donorUserId } })).toBeTruthy();
          verified.push('donor_profiles');

          const orgId = u();
          await tx.organization.create({
            data: {
              id: orgId,
              legalName: 'T Org',
              registrationNumber: `REG-${u()}`,
              region: 'Sidama',
              city: 'Hawassa',
              contactPhone: '+251911',
              verificationState: VerificationState.VERIFIED,
            },
          });
          expect(await tx.organization.findUnique({ where: { id: orgId } })).toBeTruthy();
          verified.push('organizations');

          const staffId = u();
          await tx.organizationStaff.create({
            data: {
              id: staffId,
              userId: ownerUserId,
              organizationId: orgId,
              staffRole: StaffRole.OWNER,
              invitedAt: new Date(),
            },
          });
          expect(await tx.organizationStaff.findUnique({ where: { id: staffId } })).toBeTruthy();
          verified.push('organization_staff');

          const docId = u();
          await tx.verificationDocument.create({
            data: {
              id: docId,
              organizationId: orgId,
              documentType: DocumentType.LICENCE,
              filePath: 'p/doc.pdf',
              reviewState: DocumentReviewState.AWAITING_REVIEW,
              reviewedBy: adminUserId,
            },
          });
          expect(await tx.verificationDocument.findUnique({ where: { id: docId } })).toBeTruthy();
          verified.push('verification_documents');

          const profileId = u();
          await tx.settlementProfile.create({
            data: {
              id: profileId,
              organizationId: orgId,
              mode: SettlementMode.RECORDED,
              followUpWindowDays: 14,
            },
          });
          expect(await tx.settlementProfile.findUnique({ where: { id: profileId } })).toBeTruthy();
          verified.push('settlement_profiles');

          const channelId = u();
          await tx.settlementChannel.create({
            data: {
              id: channelId,
              settlementProfileId: profileId,
              channelType: ChannelType.BANK,
              accountName: 'T',
              accountNumberMasked: '****1',
            },
          });
          expect(await tx.settlementChannel.findUnique({ where: { id: channelId } })).toBeTruthy();
          verified.push('settlement_channels');

          // --- Group 2: needs and donations ---
          const category = await tx.category.create({
            data: { nameEn: 'Health', nameAm: 'ጤና', iconKey: 'health', sortOrder: 1 },
          });
          expect(await tx.category.findUnique({ where: { id: category.id } })).toBeTruthy();
          verified.push('categories');

          const needId = u();
          await tx.need.create({
            data: {
              id: needId,
              organizationId: orgId,
              categoryId: category.id,
              title: 'T need',
              description: 'd',
              needType: NeedType.BOTH,
              targetAmount: 1000,
            },
          });
          expect(await tx.need.findUnique({ where: { id: needId } })).toBeTruthy();
          verified.push('needs');

          const needItemId = u();
          await tx.needItem.create({
            data: {
              id: needItemId,
              needId,
              itemName: 'Books',
              unit: 'carton',
              quantityRequested: 10,
            },
          });
          expect(await tx.needItem.findUnique({ where: { id: needItemId } })).toBeTruthy();
          verified.push('need_items');

          const moneyDonationId = u();
          const goodsDonationId = u();
          await tx.donation.create({
            data: {
              id: moneyDonationId,
              donorId: donorUserId,
              needId,
              organizationId: orgId,
              donationType: DonationType.MONEY,
              state: DonationState.CONFIRMED,
              confirmedBy: ownerUserId,
              confirmedAt: new Date(),
            },
          });
          await tx.donation.create({
            data: {
              id: goodsDonationId,
              donorId: donorUserId,
              needId,
              organizationId: orgId,
              donationType: DonationType.GOODS,
              state: DonationState.PENDING_CONFIRMATION,
            },
          });
          expect(await tx.donation.findUnique({ where: { id: moneyDonationId } })).toBeTruthy();
          verified.push('donations');

          await tx.monetaryDetail.create({
            data: {
              donationId: moneyDonationId,
              amount: 500,
              currency: 'ETB',
              settlementMode: SettlementMode.RECORDED,
            },
          });
          expect(
            await tx.monetaryDetail.findUnique({ where: { donationId: moneyDonationId } }),
          ).toBeTruthy();
          verified.push('monetary_details');

          const pledgeId = u();
          await tx.pledgeLine.create({
            data: {
              id: pledgeId,
              donationId: goodsDonationId,
              needItemId,
              itemName: 'Books',
              unit: 'carton',
              quantityPledged: 5,
              handoverMethod: HandoverMethod.DROP_OFF,
            },
          });
          expect(await tx.pledgeLine.findUnique({ where: { id: pledgeId } })).toBeTruthy();
          verified.push('pledge_lines');

          const txnId = u();
          await tx.paymentTransaction.create({
            data: {
              id: txnId,
              donationId: moneyDonationId,
              provider: 'test',
              providerReference: `PR-${u()}`,
              grossAmount: 500,
              providerFee: 10,
              netAmount: 490,
              state: 'SUCCEEDED',
            },
          });
          expect(await tx.paymentTransaction.findUnique({ where: { id: txnId } })).toBeTruthy();
          verified.push('payment_transactions');

          const recurringId = u();
          await tx.recurringDonation.create({
            data: {
              id: recurringId,
              donorId: donorUserId,
              organizationId: orgId,
              needId,
              amount: 100,
              intervalUnit: 'MONTHLY',
              nextRunOn: new Date(),
            },
          });
          expect(
            await tx.recurringDonation.findUnique({ where: { id: recurringId } }),
          ).toBeTruthy();
          verified.push('recurring_donations');

          const receiptId = u();
          await tx.receipt.create({
            data: {
              id: receiptId,
              donationId: moneyDonationId,
              serialNumber: `RCPT-${u()}`.slice(0, 40),
              issuedAt: new Date(),
              documentPath: 'p/r.pdf',
            },
          });
          expect(await tx.receipt.findUnique({ where: { id: receiptId } })).toBeTruthy();
          verified.push('receipts');

          // --- Group 3: volunteering and published content ---
          const oppId = u();
          await tx.volunteerOpportunity.create({
            data: {
              id: oppId,
              organizationId: orgId,
              categoryId: category.id,
              title: 'T opp',
              description: 'd',
              location: 'Hawassa',
              placesAvailable: 5,
              startsOn: new Date(),
              state: OpportunityState.OPEN,
            },
          });
          expect(await tx.volunteerOpportunity.findUnique({ where: { id: oppId } })).toBeTruthy();
          verified.push('volunteer_opportunities');

          const appId = u();
          await tx.volunteerApplication.create({
            data: {
              id: appId,
              opportunityId: oppId,
              volunteerId: donorUserId,
              state: ApplicationState.ACCEPTED,
            },
          });
          expect(await tx.volunteerApplication.findUnique({ where: { id: appId } })).toBeTruthy();
          verified.push('volunteer_applications');

          const hourLogId = u();
          await tx.volunteerHourLog.create({
            data: {
              id: hourLogId,
              applicationId: appId,
              sessionDate: new Date(),
              hours: 4,
              state: HourLogState.CONFIRMED,
            },
          });
          expect(await tx.volunteerHourLog.findUnique({ where: { id: hourLogId } })).toBeTruthy();
          verified.push('volunteer_hour_logs');

          const certId = u();
          await tx.certificate.create({
            data: {
              id: certId,
              applicationId: appId,
              serialNumber: `CERT-${u()}`.slice(0, 40),
              totalHours: 4,
              verificationCode: u().slice(0, 24),
              issuedAt: new Date(),
              documentPath: 'p/c.pdf',
            },
          });
          expect(await tx.certificate.findUnique({ where: { id: certId } })).toBeTruthy();
          verified.push('certificates');

          const postId = u();
          await tx.post.create({
            data: {
              id: postId,
              organizationId: orgId,
              needId,
              postType: PostType.IMPACT_REPORT,
              body: 'b',
              visibility: Visibility.PUBLIC,
            },
          });
          expect(await tx.post.findUnique({ where: { id: postId } })).toBeTruthy();
          verified.push('posts');

          const mediaId = u();
          await tx.postMedia.create({
            data: { id: mediaId, postId, filePath: 'p/m.jpg', mediaType: 'IMAGE', sortOrder: 1 },
          });
          expect(await tx.postMedia.findUnique({ where: { id: mediaId } })).toBeTruthy();
          verified.push('post_media');

          const commentId = u();
          await tx.comment.create({
            data: { id: commentId, postId, authorId: donorUserId, body: 'c' },
          });
          expect(await tx.comment.findUnique({ where: { id: commentId } })).toBeTruthy();
          verified.push('comments');

          // --- Group 4: engagement, notification and governance ---
          const followId = u();
          await tx.follow.create({
            data: {
              id: followId,
              followerId: donorUserId,
              subjectType: FollowSubjectType.ORGANIZATION,
              subjectId: orgId,
            },
          });
          expect(await tx.follow.findUnique({ where: { id: followId } })).toBeTruthy();
          verified.push('follows');

          const circleId = u();
          await tx.donationCircle.create({
            data: {
              id: circleId,
              ownerId: donorUserId,
              name: 'T circle',
              invitationCode: u().slice(0, 12),
            },
          });
          expect(await tx.donationCircle.findUnique({ where: { id: circleId } })).toBeTruthy();
          verified.push('donation_circles');

          const membershipId = u();
          await tx.circleMembership.create({
            data: { id: membershipId, circleId, donorId: donorUserId },
          });
          expect(
            await tx.circleMembership.findUnique({ where: { id: membershipId } }),
          ).toBeTruthy();
          verified.push('circle_memberships');

          const dedicationId = u();
          await tx.dedication.create({
            data: { id: dedicationId, donationId: moneyDonationId, honoureeName: 'H' },
          });
          expect(await tx.dedication.findUnique({ where: { id: dedicationId } })).toBeTruthy();
          verified.push('dedications');

          const shareId = u();
          await tx.shareCard.create({
            data: {
              id: shareId,
              subjectType: ShareSubjectType.POST,
              subjectId: postId,
              imagePath: 'p/s.png',
              deepLink: 'cc://p',
            },
          });
          expect(await tx.shareCard.findUnique({ where: { id: shareId } })).toBeTruthy();
          verified.push('share_cards');

          await tx.notificationPreference.create({
            data: { userId: donorUserId, channelSettings: { donation_confirmed: ['in_app'] } },
          });
          expect(
            await tx.notificationPreference.findUnique({ where: { userId: donorUserId } }),
          ).toBeTruthy();
          verified.push('notification_preferences');

          const notifId = u();
          await tx.notification.create({
            data: {
              id: notifId,
              recipientId: donorUserId,
              kind: NotificationKind.DONATION_CONFIRMED,
              payload: { donationId: moneyDonationId },
              channel: NotificationChannel.IN_APP,
            },
          });
          expect(await tx.notification.findUnique({ where: { id: notifId } })).toBeTruthy();
          verified.push('notifications');

          const reportId = u();
          await tx.moderationReport.create({
            data: {
              id: reportId,
              reporterId: donorUserId,
              targetType: ModerationTargetType.POST,
              targetId: postId,
              reason: ReportReason.OTHER,
            },
          });
          expect(await tx.moderationReport.findUnique({ where: { id: reportId } })).toBeTruthy();
          verified.push('moderation_reports');

          const audit = await tx.auditLog.create({
            data: {
              actorId: adminUserId,
              action: 'donation.confirmed',
              targetType: 'donation',
              targetId: moneyDonationId,
              beforeValue: { state: 'PENDING_CONFIRMATION' },
              afterValue: { state: 'CONFIRMED' },
              ipAddress: '127.0.0.1',
            },
          });
          expect(await tx.auditLog.findUnique({ where: { id: audit.id } })).toBeTruthy();
          verified.push('audit_log');

          // Every table has been written and read; undo it all.
          throw new Rollback();
        },
        { timeout: 30000 },
      );
    } catch (error) {
      if (!(error instanceof Rollback)) throw error;
    }

    expect(verified).toHaveLength(32);
  });
});
