import { Injectable } from '@nestjs/common';

/**
 * FM-12 Volunteer Opportunity Management. Data access: this module reads the tables it owns (Chapter 4 Table 4.2)
 * through the global PrismaService, and reaches another subsystem only through its service.
 * Queries arrive with FR-125 to FR-129.
 */
@Injectable()
export class VolunteerOpportunitiesRepository {}
