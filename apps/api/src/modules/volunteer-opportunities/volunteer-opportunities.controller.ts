import { Controller } from '@nestjs/common';

/**
 * FM-12 Volunteer Opportunity Management. Routes live under /api/v1/volunteer-opportunities.
 * A controller validates shape and delegates to VolunteerOpportunitiesService; it holds no rule of the
 * domain (Chapter 4 §4.1). Endpoints and the service injection arrive with FR-125 to FR-129.
 */
@Controller('volunteer-opportunities')
export class VolunteerOpportunitiesController {}
