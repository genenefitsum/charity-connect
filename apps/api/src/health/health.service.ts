import { Injectable } from '@nestjs/common';
import { API_VERSION } from '@charity-connect/shared';
import { PrismaService } from '../prisma/prisma.service';

/** Shape returned by the liveness endpoint. */
export interface HealthStatus {
  status: 'ok';
  version: string;
  commit: string;
  timestamp: string;
}

/** Shape returned by the database readiness endpoint. */
export interface DbHealthStatus {
  status: 'ok' | 'error';
  database: 'up' | 'down';
  timestamp: string;
}

@Injectable()
export class HealthService {
  constructor(private readonly prisma: PrismaService) {}

  /** Liveness: does not touch the database. */
  check(): HealthStatus {
    return {
      status: 'ok',
      version: API_VERSION,
      commit: process.env.COMMIT_SHA ?? 'unknown',
      timestamp: new Date().toISOString(),
    };
  }

  /** Readiness: proves the database is reachable with a trivial query. */
  async checkDb(): Promise<DbHealthStatus> {
    await this.prisma.$queryRaw`SELECT 1`;
    return {
      status: 'ok',
      database: 'up',
      timestamp: new Date().toISOString(),
    };
  }
}
