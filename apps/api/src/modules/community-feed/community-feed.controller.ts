import { Controller } from '@nestjs/common';

/**
 * FM-16 Community Feed. Routes live under /api/v1/community-feed.
 * A controller validates shape and delegates to CommunityFeedService; it holds no rule of the
 * domain (Chapter 4 §4.1). Endpoints and the service injection arrive with FR-155 to FR-160.
 */
@Controller('community-feed')
export class CommunityFeedController {}
