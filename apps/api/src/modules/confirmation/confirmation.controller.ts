import { Controller } from '@nestjs/common';

/**
 * FM-10 Confirmation, Acknowledgement and Receipts. Routes live under /api/v1/confirmation.
 * A controller validates shape and delegates to ConfirmationService; it holds no rule of the
 * domain (Chapter 4 §4.1). Endpoints and the service injection arrive with FR-104 to FR-112.
 */
@Controller('confirmation')
export class ConfirmationController {}
