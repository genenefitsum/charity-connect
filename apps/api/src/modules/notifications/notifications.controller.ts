import { Controller } from '@nestjs/common';

/**
 * FM-18 Notifications and Alerts. Routes live under /api/v1/notifications.
 * A controller validates shape and delegates to NotificationsService; it holds no rule of the
 * domain (Chapter 4 §4.1). Endpoints and the service injection arrive with FR-175 to FR-187.
 */
@Controller('notifications')
export class NotificationsController {}
