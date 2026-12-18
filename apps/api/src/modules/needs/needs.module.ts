import { Module } from '@nestjs/common';
import { NeedsController } from './needs.controller';
import { NeedsService } from './needs.service';
import { NeedsRepository } from './needs.repository';

/**
 * FM-06 Needs Management (FR-056 to FR-065).
 * Specification: Chapter 3, Table 3.6. Arrives in phase P3.
 *
 * Skeleton: the three-file shape (controller delegates, service holds the rules, repository
 * owns the tables) is fixed now so the module looks the same when its requirements are built.
 */
@Module({
  controllers: [NeedsController],
  providers: [NeedsService, NeedsRepository],
})
export class NeedsModule {}
