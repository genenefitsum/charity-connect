import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { OrganizationVerificationService } from '../modules/organizations/organization-verification.service';
import { NeedsService } from '../modules/needs/needs.service';

/**
 * The platform's scheduled maintenance. Runs once a day, off-peak: it expires needs whose
 * deadline has passed (FR-061) and moves verifications that have lapsed back to review
 * (FR-029). Both routines are idempotent, so a missed or repeated run is harmless.
 */
@Injectable()
export class ScheduledTasksService {
  private readonly logger = new Logger(ScheduledTasksService.name);

  constructor(
    private readonly verification: OrganizationVerificationService,
    private readonly needs: NeedsService,
  ) {}

  @Cron(CronExpression.EVERY_DAY_AT_2AM)
  async runDailyMaintenance(): Promise<void> {
    const expiredNeeds = await this.needs.expireOverdue();
    const lapsedOrgs = await this.verification.runRevalidationSweep();
    this.logger.log(
      `Daily maintenance: ${expiredNeeds} needs expired, ${lapsedOrgs} verifications lapsed.`,
    );
  }
}
