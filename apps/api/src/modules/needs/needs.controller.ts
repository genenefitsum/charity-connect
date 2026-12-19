import { Controller } from '@nestjs/common';

/**
 * FM-06 Needs Management. Routes live under /api/v1/needs.
 * A controller validates shape and delegates to NeedsService; it holds no rule of the
 * domain (Chapter 4 §4.1). Endpoints and the service injection arrive with FR-056 to FR-065.
 */
@Controller('needs')
export class NeedsController {}
