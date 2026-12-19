import { Injectable } from '@nestjs/common';

/**
 * FM-20 Administration and Platform Governance. Data access: this module reads the tables it owns (Chapter 4 Table 4.2)
 * through the global PrismaService, and reaches another subsystem only through its service.
 * Queries arrive with FR-196 to FR-203.
 */
@Injectable()
export class GovernanceRepository {}
