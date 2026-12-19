import { Controller } from '@nestjs/common';

/**
 * FM-19 Reporting, Complaints and Moderation. Routes live under /api/v1/moderation.
 * A controller validates shape and delegates to ModerationService; it holds no rule of the
 * domain (Chapter 4 §4.1). Endpoints and the service injection arrive with FR-188 to FR-195.
 */
@Controller('moderation')
export class ModerationController {}
