import { Controller } from '@nestjs/common';

/**
 * FM-15 Impact Reporting. Routes live under /api/v1/impact-reporting.
 * A controller validates shape and delegates to ImpactReportingService; it holds no rule of the
 * domain (Chapter 4 §4.1). Endpoints and the service injection arrive with FR-147 to FR-154.
 */
@Controller('impact-reporting')
export class ImpactReportingController {}
