import { Controller } from '@nestjs/common';

/**
 * FM-13 Volunteer Application and Participation. Routes live under /api/v1/volunteer-participation.
 * A controller validates shape and delegates to VolunteerParticipationService; it holds no rule of the
 * domain (Chapter 4 §4.1). Endpoints and the service injection arrive with FR-130 to FR-140.
 */
@Controller('volunteer-participation')
export class VolunteerParticipationController {}
