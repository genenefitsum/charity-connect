import { Injectable } from '@nestjs/common';

/**
 * FM-04 Discovery and Search. Data access: this module reads the tables it owns (Chapter 4 Table 4.2)
 * through the global PrismaService, and reaches another subsystem only through its service.
 * Queries arrive with FR-037 to FR-043.
 */
@Injectable()
export class DiscoveryRepository {}
