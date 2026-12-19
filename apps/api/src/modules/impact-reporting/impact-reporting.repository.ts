import { Injectable } from '@nestjs/common';

/**
 * FM-15 Impact Reporting. Data access: this module reads the tables it owns (Chapter 4 Table 4.2)
 * through the global PrismaService, and reaches another subsystem only through its service.
 * Queries arrive with FR-147 to FR-154.
 */
@Injectable()
export class ImpactReportingRepository {}
