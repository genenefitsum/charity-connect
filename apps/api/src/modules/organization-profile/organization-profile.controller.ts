import { Controller } from '@nestjs/common';

/**
 * FM-03 Organization Profile and Branch Sub-accounts. Routes live under /api/v1/organization-profile.
 * A controller validates shape and delegates to OrganizationProfileService; it holds no rule of the
 * domain (Chapter 4 §4.1). Endpoints and the service injection arrive with FR-030 to FR-036.
 */
@Controller('organization-profile')
export class OrganizationProfileController {}
