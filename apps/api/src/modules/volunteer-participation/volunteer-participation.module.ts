import { Module } from '@nestjs/common';
import { VolunteerParticipationController } from './volunteer-participation.controller';
import { VolunteerParticipationService } from './volunteer-participation.service';
import { VolunteerParticipationRepository } from './volunteer-participation.repository';

/**
 * FM-13 Volunteer Application and Participation (FR-130 to FR-140).
 * Specification: Chapter 3, Table 3.13. Arrives in phase P5.
 *
 * Skeleton: the three-file shape (controller delegates, service holds the rules, repository
 * owns the tables) is fixed now so the module looks the same when its requirements are built.
 */
@Module({
  controllers: [VolunteerParticipationController],
  providers: [VolunteerParticipationService, VolunteerParticipationRepository],
})
export class VolunteerParticipationModule {}
