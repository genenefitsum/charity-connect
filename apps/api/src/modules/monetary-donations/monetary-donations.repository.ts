import { Injectable } from '@nestjs/common';

/**
 * FM-07 Monetary Donation. Data access: this module reads the tables it owns (Chapter 4 Table 4.2)
 * through the global PrismaService, and reaches another subsystem only through its service.
 * Queries arrive with FR-066 to FR-084.
 */
@Injectable()
export class MonetaryDonationsRepository {}
