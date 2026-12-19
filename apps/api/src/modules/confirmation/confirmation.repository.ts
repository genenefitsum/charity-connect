import { Injectable } from '@nestjs/common';

/**
 * FM-10 Confirmation, Acknowledgement and Receipts. Data access: this module reads the tables it owns (Chapter 4 Table 4.2)
 * through the global PrismaService, and reaches another subsystem only through its service.
 * Queries arrive with FR-104 to FR-112.
 */
@Injectable()
export class ConfirmationRepository {}
