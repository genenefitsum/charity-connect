import { Module } from '@nestjs/common';
import { OrganizationProfileController } from './organization-profile.controller';
import { OrganizationProfileService } from './organization-profile.service';
import { OrganizationProfileRepository } from './organization-profile.repository';

/**
 * FM-03 Organization Profile and Branch Sub-accounts (FR-030 to FR-036).
 * Specification: Chapter 3, Table 3.3. Arrives in phase P3.
 *
 * Skeleton: the three-file shape (controller delegates, service holds the rules, repository
 * owns the tables) is fixed now so the module looks the same when its requirements are built.
 */
@Module({
  controllers: [OrganizationProfileController],
  providers: [OrganizationProfileService, OrganizationProfileRepository],
})
export class OrganizationProfileModule {}
