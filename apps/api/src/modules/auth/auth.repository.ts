import { Injectable } from '@nestjs/common';

/**
 * FM-01 Account Registration and Authentication. Data access: this module reads the tables it owns (Chapter 4 Table 4.2)
 * through the global PrismaService, and reaches another subsystem only through its service.
 * Queries arrive with FR-001 to FR-013.
 */
@Injectable()
export class AuthRepository {}
