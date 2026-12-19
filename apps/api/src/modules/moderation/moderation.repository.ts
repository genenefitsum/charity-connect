import { Injectable } from '@nestjs/common';

/**
 * FM-19 Reporting, Complaints and Moderation. Data access: this module reads the tables it owns (Chapter 4 Table 4.2)
 * through the global PrismaService, and reaches another subsystem only through its service.
 * Queries arrive with FR-188 to FR-195.
 */
@Injectable()
export class ModerationRepository {}
