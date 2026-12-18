import { Injectable } from '@nestjs/common';

/**
 * FM-03 Organization Profile and Branch Sub-accounts. Data access: this module reads the tables it owns (Chapter 4 Table 4.2)
 * through the global PrismaService, and reaches another subsystem only through its service.
 * Queries arrive with FR-030 to FR-036.
 */
@Injectable()
export class OrganizationProfileRepository {}
