import { Controller, Get } from '@nestjs/common';
import { DbHealthStatus, HealthService, HealthStatus } from './health.service';

/**
 * Health endpoints. With the global prefix these resolve to:
 *   GET /api/v1/health      - liveness, no database access
 *   GET /api/v1/health/db   - database connectivity
 */
@Controller('health')
export class HealthController {
  constructor(private readonly health: HealthService) {}

  @Get()
  check(): HealthStatus {
    return this.health.check();
  }

  @Get('db')
  checkDb(): Promise<DbHealthStatus> {
    return this.health.checkDb();
  }
}
