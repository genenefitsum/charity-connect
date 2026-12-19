import { Injectable } from '@nestjs/common';

/**
 * FM-22 Settlement Modes and Confirmation Follow-up. Data access: this module reads the tables it owns (Chapter 4 Table 4.2)
 * through the global PrismaService, and reaches another subsystem only through its service.
 * Queries arrive with FR-214 to FR-223.
 */
@Injectable()
export class SettlementRepository {}
