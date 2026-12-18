import { Controller } from '@nestjs/common';

/**
 * FM-21 Language, Calendar and Accessibility. Routes live under /api/v1/locale.
 * A controller validates shape and delegates to LocaleService; it holds no rule of the
 * domain (Chapter 4 §4.1). Endpoints and the service injection arrive with FR-204 to FR-213.
 */
@Controller('locale')
export class LocaleController {}
