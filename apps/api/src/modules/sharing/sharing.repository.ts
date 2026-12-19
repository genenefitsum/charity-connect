import { Injectable } from '@nestjs/common';

/**
 * FM-17 Sharing and Amplification. Data access: this module reads the tables it owns (Chapter 4 Table 4.2)
 * through the global PrismaService, and reaches another subsystem only through its service.
 * Queries arrive with FR-161 to FR-174.
 */
@Injectable()
export class SharingRepository {}
