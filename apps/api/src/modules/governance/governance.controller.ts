import { Controller } from '@nestjs/common';

/**
 * FM-20 Administration and Platform Governance. Routes live under /api/v1/governance.
 * A controller validates shape and delegates to GovernanceService; it holds no rule of the
 * domain (Chapter 4 §4.1). Endpoints and the service injection arrive with FR-196 to FR-203.
 */
@Controller('governance')
export class GovernanceController {}
