import { Module } from '@nestjs/common';
import { OrganizationsModule } from '../modules/organizations/organizations.module';
import { NeedsModule } from '../modules/needs/needs.module';
import { ScheduledTasksService } from './scheduled-tasks.service';

/**
 * Hosts the platform's scheduled maintenance. Imports the organizations and needs modules so the
 * job drives the revalidation sweep and need expiry through their services, never the tables.
 * ScheduleModule.forRoot() is registered once in AppModule.
 */
@Module({
  imports: [OrganizationsModule, NeedsModule],
  providers: [ScheduledTasksService],
})
export class JobsModule {}
