import { Injectable } from '@nestjs/common';

/**
 * FM-08 Goods Pledging. Data access: this module reads the tables it owns (Chapter 4 Table 4.2)
 * through the global PrismaService, and reaches another subsystem only through its service.
 * Queries arrive with FR-085 to FR-094.
 */
@Injectable()
export class GoodsPledgesRepository {}
