import { API_VERSION } from '@charity-connect/shared';
import { HealthService } from './health.service';
import type { PrismaService } from '../prisma/prisma.service';

/**
 * Trivial unit test that proves the Jest unit runner works and that the liveness
 * payload reports the shared API version without touching the database.
 */
describe('HealthService', () => {
  const service = new HealthService({} as PrismaService);

  it('reports an ok liveness status carrying the shared API version', () => {
    const result = service.check();

    expect(result.status).toBe('ok');
    expect(result.version).toBe(API_VERSION);
    expect(typeof result.timestamp).toBe('string');
    expect(() => new Date(result.timestamp)).not.toThrow();
  });
});
