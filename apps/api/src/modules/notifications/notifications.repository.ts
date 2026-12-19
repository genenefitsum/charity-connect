import { Injectable } from '@nestjs/common';

/**
 * FM-18 Notifications and Alerts. Data access: this module reads the tables it owns (Chapter 4 Table 4.2)
 * through the global PrismaService, and reaches another subsystem only through its service.
 * Queries arrive with FR-175 to FR-187.
 */
@Injectable()
export class NotificationsRepository {}
