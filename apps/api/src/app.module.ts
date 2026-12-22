import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ScheduleModule } from '@nestjs/schedule';
import { join } from 'node:path';
import { envValidationOptions, envValidationSchema } from './config/env.validation';
import { PrismaModule } from './prisma/prisma.module';
import { AuditModule } from './audit/audit.module';
import { CommonModule } from './common/common.module';
import { SecurityModule } from './common/auth/security.module';
import { FilesModule } from './common/files/files.module';
import { HealthModule } from './health/health.module';
import { AuthModule } from './modules/auth/auth.module';
import { OrganizationsModule } from './modules/organizations/organizations.module';
import { OrganizationProfileModule } from './modules/organization-profile/organization-profile.module';
import { DiscoveryModule } from './modules/discovery/discovery.module';
import { FollowingModule } from './modules/following/following.module';
import { NeedsModule } from './modules/needs/needs.module';
import { MonetaryDonationsModule } from './modules/monetary-donations/monetary-donations.module';
import { GoodsPledgesModule } from './modules/goods-pledges/goods-pledges.module';
import { DonationCirclesModule } from './modules/donation-circles/donation-circles.module';
import { ConfirmationModule } from './modules/confirmation/confirmation.module';
import { DonationRecordsModule } from './modules/donation-records/donation-records.module';
import { VolunteerOpportunitiesModule } from './modules/volunteer-opportunities/volunteer-opportunities.module';
import { VolunteerParticipationModule } from './modules/volunteer-participation/volunteer-participation.module';
import { CertificatesModule } from './modules/certificates/certificates.module';
import { ImpactReportingModule } from './modules/impact-reporting/impact-reporting.module';
import { CommunityFeedModule } from './modules/community-feed/community-feed.module';
import { SharingModule } from './modules/sharing/sharing.module';
import { NotificationsModule } from './modules/notifications/notifications.module';
import { ModerationModule } from './modules/moderation/moderation.module';
import { GovernanceModule } from './modules/governance/governance.module';
import { LocaleModule } from './modules/locale/locale.module';
import { SettlementModule } from './modules/settlement/settlement.module';
import { JobsModule } from './jobs/jobs.module';

/**
 * Application root. Imports the cross-cutting infrastructure (configuration, database,
 * audit log, HTTP envelopes, health) and all 22 functional modules (FM-01 to FM-22),
 * so the shape of the whole system is visible in one place from the first phase.
 */
@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      // Single source of truth is the repo-root .env. A workspace-local .env, if present,
      // takes precedence for per-developer overrides.
      envFilePath: [join(process.cwd(), '.env'), join(process.cwd(), '..', '..', '.env')],
      validationSchema: envValidationSchema,
      validationOptions: envValidationOptions,
    }),
    ScheduleModule.forRoot(),
    PrismaModule,
    AuditModule,
    CommonModule,
    SecurityModule,
    FilesModule,
    HealthModule,

    // Functional modules (FM-01 to FM-22), in module order.
    AuthModule,
    OrganizationsModule,
    OrganizationProfileModule,
    DiscoveryModule,
    FollowingModule,
    NeedsModule,
    MonetaryDonationsModule,
    GoodsPledgesModule,
    DonationCirclesModule,
    ConfirmationModule,
    DonationRecordsModule,
    VolunteerOpportunitiesModule,
    VolunteerParticipationModule,
    CertificatesModule,
    ImpactReportingModule,
    CommunityFeedModule,
    SharingModule,
    NotificationsModule,
    ModerationModule,
    GovernanceModule,
    LocaleModule,
    SettlementModule,
    JobsModule,
  ],
})
export class AppModule {}
