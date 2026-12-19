import { Controller } from '@nestjs/common';

/**
 * FM-07 Monetary Donation. Routes live under /api/v1/monetary-donations.
 * A controller validates shape and delegates to MonetaryDonationsService; it holds no rule of the
 * domain (Chapter 4 §4.1). Endpoints and the service injection arrive with FR-066 to FR-084.
 */
@Controller('monetary-donations')
export class MonetaryDonationsController {}
