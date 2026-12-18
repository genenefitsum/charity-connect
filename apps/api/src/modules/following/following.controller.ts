import { Controller } from '@nestjs/common';

/**
 * FM-05 Following and Personalised Discovery. Routes live under /api/v1/following.
 * A controller validates shape and delegates to FollowingService; it holds no rule of the
 * domain (Chapter 4 §4.1). Endpoints and the service injection arrive with FR-044 to FR-055.
 */
@Controller('following')
export class FollowingController {}
