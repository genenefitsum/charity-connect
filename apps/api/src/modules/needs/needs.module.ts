import { Module } from '@nestjs/common';
import { OrganizationsModule } from '../organizations/organizations.module';
import { NeedsController } from './needs.controller';
import { NeedsService } from './needs.service';
import { NeedsRepository } from './needs.repository';

/**
 * FM-06 Needs Management (FR-056 to FR-065). Specification: Chapter 3, Table 3.6.
 *
 * Imports OrganizationsModule to reach the verification gate (I-1): a need is published only for
 * the caller's own verified organization. Notifications and the audit log come from their global
 * modules. Exports NeedsService so the P5 confirmation service can drive the Fulfilled transition.
 */
@Module({
  imports: [OrganizationsModule],
  controllers: [NeedsController],
  providers: [NeedsService, NeedsRepository],
  exports: [NeedsService],
})
export class NeedsModule {}
