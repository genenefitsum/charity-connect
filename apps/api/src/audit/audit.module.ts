import { Global, Module } from '@nestjs/common';
import { AuditLogService } from './audit-log.service';

/**
 * Global audit module. Exposes the single AuditLogService to every feature module so the
 * append-only log (invariant I-7) is written through one reusable writer, never re-implemented.
 */
@Global()
@Module({
  providers: [AuditLogService],
  exports: [AuditLogService],
})
export class AuditModule {}
