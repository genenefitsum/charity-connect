import { Injectable } from '@nestjs/common';

/**
 * FM-21 Language, Calendar and Accessibility. Data access: this module reads the tables it owns (Chapter 4 Table 4.2)
 * through the global PrismaService, and reaches another subsystem only through its service.
 * Queries arrive with FR-204 to FR-213.
 */
@Injectable()
export class LocaleRepository {}
