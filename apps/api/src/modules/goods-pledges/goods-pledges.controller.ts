import { Controller } from '@nestjs/common';

/**
 * FM-08 Goods Pledging. Routes live under /api/v1/goods-pledges.
 * A controller validates shape and delegates to GoodsPledgesService; it holds no rule of the
 * domain (Chapter 4 §4.1). Endpoints and the service injection arrive with FR-085 to FR-094.
 */
@Controller('goods-pledges')
export class GoodsPledgesController {}
