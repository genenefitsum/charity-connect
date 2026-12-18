import { Module } from '@nestjs/common';
import { DiscoveryController } from './discovery.controller';
import { DiscoveryService } from './discovery.service';
import { DiscoveryRepository } from './discovery.repository';

/**
 * FM-04 Discovery and Search (FR-037 to FR-043).
 * Specification: Chapter 3, Table 3.4. Arrives in phase P4.
 *
 * Skeleton: the three-file shape (controller delegates, service holds the rules, repository
 * owns the tables) is fixed now so the module looks the same when its requirements are built.
 */
@Module({
  controllers: [DiscoveryController],
  providers: [DiscoveryService, DiscoveryRepository],
})
export class DiscoveryModule {}
