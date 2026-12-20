import { Module } from '@nestjs/common';
import { DiscoveryController } from './discovery.controller';
import { DiscoveryService } from './discovery.service';
import { DiscoveryRepository } from './discovery.repository';

/**
 * FM-04 Discovery and Search (FR-037 to FR-043). Specification: Chapter 3, Table 3.4.
 *
 * A read-only aggregator over verified organizations, open needs and published posts; it owns no
 * table. The audit log (for anonymous zero-result searches) comes from its global module.
 */
@Module({
  controllers: [DiscoveryController],
  providers: [DiscoveryService, DiscoveryRepository],
})
export class DiscoveryModule {}
