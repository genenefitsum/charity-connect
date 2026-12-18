import { Controller } from '@nestjs/common';

/**
 * FM-01 Account Registration and Authentication. Routes live under /api/v1/auth.
 * A controller validates shape and delegates to AuthService; it holds no rule of the
 * domain (Chapter 4 §4.1). Endpoints and the service injection arrive with FR-001 to FR-013.
 */
@Controller('auth')
export class AuthController {}
