import { Injectable } from '@nestjs/common';
import { AuditLog, Category } from '@prisma/client';
import { AuditLogService } from '../../audit/audit-log.service';
import { DashboardIndicators, GovernanceRepository } from './governance.repository';
import { CreateCategoryDto, UpdateCategoryDto } from './dto/category.dto';

/**
 * FM-20 application layer (FR-196 to FR-203, for the parts the schema supports). Presents the
 * platform dashboard (FR-200), serves the read-only audit log (FR-202), and maintains the cause
 * categories reference data (FR-199). Every reference-data change is itself audited.
 */
@Injectable()
export class GovernanceService {
  constructor(
    private readonly repo: GovernanceRepository,
    private readonly audit: AuditLogService,
  ) {}

  dashboard(): Promise<DashboardIndicators> {
    return this.repo.dashboard();
  }

  /** The audit log with its BigInt id rendered as a string, since JSON cannot carry a BigInt. */
  async listAudit(
    limit = 50,
    before?: string,
  ): Promise<Array<Omit<AuditLog, 'id'> & { id: string }>> {
    const rows = await this.repo.listAudit(
      Math.min(limit, 200),
      before ? BigInt(before) : undefined,
    );
    return rows.map((row) => ({ ...row, id: row.id.toString() }));
  }

  listCategories(): Promise<Category[]> {
    return this.repo.listCategories();
  }

  async createCategory(adminId: string, dto: CreateCategoryDto, ip?: string): Promise<Category> {
    const category = await this.repo.createCategory(dto);
    await this.audit.record({
      actorId: adminId,
      action: 'category.created',
      targetType: 'category',
      targetId: String(category.id),
      afterValue: { nameEn: category.nameEn },
      ipAddress: ip ?? null,
    });
    return category;
  }

  async updateCategory(
    adminId: string,
    id: number,
    dto: UpdateCategoryDto,
    ip?: string,
  ): Promise<Category> {
    const category = await this.repo.updateCategory(id, dto);
    await this.audit.record({
      actorId: adminId,
      action: 'category.updated',
      targetType: 'category',
      targetId: String(id),
      afterValue: { ...dto },
      ipAddress: ip ?? null,
    });
    return category;
  }
}
