import { Controller } from '@nestjs/common';

/**
 * FM-04 Discovery and Search. Routes live under /api/v1/discovery.
 * A controller validates shape and delegates to DiscoveryService; it holds no rule of the
 * domain (Chapter 4 §4.1). Endpoints and the service injection arrive with FR-037 to FR-043.
 */
@Controller('discovery')
export class DiscoveryController {}
