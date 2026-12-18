import { Injectable } from '@nestjs/common';

/**
 * FM-16 Community Feed. Data access: this module reads the tables it owns (Chapter 4 Table 4.2)
 * through the global PrismaService, and reaches another subsystem only through its service.
 * Queries arrive with FR-155 to FR-160.
 */
@Injectable()
export class CommunityFeedRepository {}
