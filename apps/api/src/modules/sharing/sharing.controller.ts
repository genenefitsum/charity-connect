import { Controller } from '@nestjs/common';

/**
 * FM-17 Sharing and Amplification. Routes live under /api/v1/sharing.
 * A controller validates shape and delegates to SharingService; it holds no rule of the
 * domain (Chapter 4 §4.1). Endpoints and the service injection arrive with FR-161 to FR-174.
 */
@Controller('sharing')
export class SharingController {}
