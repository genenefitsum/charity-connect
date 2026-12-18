import { Controller } from '@nestjs/common';

/**
 * FM-02 Organization Registration and Verification. Routes live under /api/v1/organizations.
 * A controller validates shape and delegates to OrganizationsService; it holds no rule of the
 * domain (Chapter 4 §4.1). Endpoints and the service injection arrive with FR-014 to FR-029.
 */
@Controller('organizations')
export class OrganizationsController {}
