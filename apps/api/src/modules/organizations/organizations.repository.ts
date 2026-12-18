import { Injectable } from '@nestjs/common';

/**
 * FM-02 Organization Registration and Verification. Data access: this module reads the tables it owns (Chapter 4 Table 4.2)
 * through the global PrismaService, and reaches another subsystem only through its service.
 * Queries arrive with FR-014 to FR-029.
 */
@Injectable()
export class OrganizationsRepository {}
