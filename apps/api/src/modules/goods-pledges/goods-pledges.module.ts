import { Module } from '@nestjs/common';
import { GoodsPledgesController } from './goods-pledges.controller';
import { GoodsPledgesService } from './goods-pledges.service';
import { GoodsPledgesRepository } from './goods-pledges.repository';

/**
 * FM-08 Goods Pledging (FR-085 to FR-094).
 * Specification: Chapter 3, Table 3.8. Arrives in phase P5.
 *
 * Skeleton: the three-file shape (controller delegates, service holds the rules, repository
 * owns the tables) is fixed now so the module looks the same when its requirements are built.
 */
@Module({
  controllers: [GoodsPledgesController],
  providers: [GoodsPledgesService, GoodsPledgesRepository],
})
export class GoodsPledgesModule {}
