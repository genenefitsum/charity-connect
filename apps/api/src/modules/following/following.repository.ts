import { Injectable } from '@nestjs/common';

/**
 * FM-05 Following and Personalised Discovery. Data access: this module reads the tables it owns (Chapter 4 Table 4.2)
 * through the global PrismaService, and reaches another subsystem only through its service.
 * Queries arrive with FR-044 to FR-055.
 */
@Injectable()
export class FollowingRepository {}
