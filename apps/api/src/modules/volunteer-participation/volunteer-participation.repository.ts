import { Injectable } from '@nestjs/common';

/**
 * FM-13 Volunteer Application and Participation. Data access: this module reads the tables it owns (Chapter 4 Table 4.2)
 * through the global PrismaService, and reaches another subsystem only through its service.
 * Queries arrive with FR-130 to FR-140.
 */
@Injectable()
export class VolunteerParticipationRepository {}
