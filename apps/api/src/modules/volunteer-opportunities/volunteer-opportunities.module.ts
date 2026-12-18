import { Module } from '@nestjs/common';
import { VolunteerOpportunitiesController } from './volunteer-opportunities.controller';
import { VolunteerOpportunitiesService } from './volunteer-opportunities.service';
import { VolunteerOpportunitiesRepository } from './volunteer-opportunities.repository';

/**
 * FM-12 Volunteer Opportunity Management (FR-125 to FR-129).
 * Specification: Chapter 3, Table 3.12. Arrives in phase P5.
 *
 * Skeleton: the three-file shape (controller delegates, service holds the rules, repository
 * owns the tables) is fixed now so the module looks the same when its requirements are built.
 */
@Module({
  controllers: [VolunteerOpportunitiesController],
  providers: [VolunteerOpportunitiesService, VolunteerOpportunitiesRepository],
})
export class VolunteerOpportunitiesModule {}
