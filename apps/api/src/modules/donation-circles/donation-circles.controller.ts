import { Controller } from '@nestjs/common';

/**
 * FM-09 Donation Circles. Routes live under /api/v1/donation-circles.
 * A controller validates shape and delegates to DonationCirclesService; it holds no rule of the
 * domain (Chapter 4 §4.1). Endpoints and the service injection arrive with FR-095 to FR-103.
 */
@Controller('donation-circles')
export class DonationCirclesController {}
