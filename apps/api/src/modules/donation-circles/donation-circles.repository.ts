import { Injectable } from '@nestjs/common';

/**
 * FM-09 Donation Circles. Data access: this module reads the tables it owns (Chapter 4 Table 4.2)
 * through the global PrismaService, and reaches another subsystem only through its service.
 * Queries arrive with FR-095 to FR-103.
 */
@Injectable()
export class DonationCirclesRepository {}
