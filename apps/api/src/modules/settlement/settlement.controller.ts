import { Controller } from '@nestjs/common';

/**
 * FM-22 Settlement Modes and Confirmation Follow-up. Routes live under /api/v1/settlement.
 * A controller validates shape and delegates to SettlementService; it holds no rule of the
 * domain (Chapter 4 §4.1). Endpoints and the service injection arrive with FR-214 to FR-223.
 */
@Controller('settlement')
export class SettlementController {}
