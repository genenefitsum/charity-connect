import { Injectable } from '@nestjs/common';

/**
 * FM-14 Digital Volunteer Certificate. Data access: this module reads the tables it owns (Chapter 4 Table 4.2)
 * through the global PrismaService, and reaches another subsystem only through its service.
 * Queries arrive with FR-141 to FR-146.
 */
@Injectable()
export class CertificatesRepository {}
