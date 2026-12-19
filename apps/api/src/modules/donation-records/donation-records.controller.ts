import { Controller } from '@nestjs/common';

/**
 * FM-11 Donation History and Records Wallet. Routes live under /api/v1/donation-records.
 * A controller validates shape and delegates to DonationRecordsService; it holds no rule of the
 * domain (Chapter 4 §4.1). Endpoints and the service injection arrive with FR-113 to FR-124.
 */
@Controller('donation-records')
export class DonationRecordsController {}
