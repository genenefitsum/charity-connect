import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  NotificationChannel,
  NotificationKind,
  Organization,
  VerificationState,
} from '@prisma/client';
import { AuditLogService } from '../../audit/audit-log.service';
import { NotificationsService } from '../notifications/notifications.service';
import { OrganizationsRepository } from './organizations.repository';
import { DEFAULT_VALIDITY_MONTHS } from './organization.constants';

/**
 * FM-02 verification state machine (Figure 4.2, reconciled in ADR 0003) and the publishing gate
 * for invariant I-1. Every decision writes an immutable audit row with the deciding administrator,
 * the decision, the reason and the time (FR-023), and notifies the organization of the outcome in
 * the application and by electronic mail (FR-024). The transition names in the log carry the full
 * six-state history even though the stored enum has four values.
 */
@Injectable()
export class OrganizationVerificationService {
  constructor(
    private readonly repo: OrganizationsRepository,
    private readonly audit: AuditLogService,
    private readonly notifications: NotificationsService,
  ) {}

  /** FR-018: the verification queue — applications awaiting a decision, oldest first. */
  listQueue() {
    return this.repo.listByState(VerificationState.PENDING);
  }

  /** FR-019: open one dossier, with its declared particulars and its documents. */
  async getDossier(organizationId: string) {
    const org = await this.repo.findWithDocuments(organizationId);
    if (!org) throw new NotFoundException('Organization not found.');
    return org;
  }

  /** Invariant I-1: only a VERIFIED organization may publish or receive a donation. */
  async assertVerified(organizationId: string): Promise<Organization> {
    const org = await this.repo.findById(organizationId);
    if (!org) throw new NotFoundException('Organization not found.');
    if (org.verificationState !== VerificationState.VERIFIED) {
      throw new ForbiddenException('The organization is not verified.');
    }
    return org;
  }

  /**
   * Resolve the verified organization a staff account acts for, applying the gate in one place
   * (I-1). Used by the publishing services so a need, opportunity or post is created only for a
   * caller's own verified organization.
   */
  async resolveStaffOrganization(userId: string): Promise<Organization> {
    const staff = await this.repo.findStaffByUserId(userId);
    if (!staff || staff.acceptedAt === null) {
      throw new ForbiddenException('This account does not act for an organization.');
    }
    return this.assertVerified(staff.organizationId);
  }

  private async require(organizationId: string): Promise<Organization> {
    const org = await this.repo.findById(organizationId);
    if (!org) throw new NotFoundException('Organization not found.');
    return org;
  }

  private ensureState(org: Organization, allowed: VerificationState[]): void {
    if (!allowed.includes(org.verificationState)) {
      throw new ConflictException(
        `This decision is not available while the organization is ${org.verificationState}.`,
      );
    }
  }

  /** FR-020: approve a pending application, setting the validity window. */
  async approve(
    organizationId: string,
    adminId: string,
    validityMonths: number | undefined,
    ip?: string,
  ): Promise<Organization> {
    const org = await this.require(organizationId);
    this.ensureState(org, [VerificationState.PENDING]);

    const verifiedUntil = new Date();
    verifiedUntil.setMonth(verifiedUntil.getMonth() + (validityMonths ?? DEFAULT_VALIDITY_MONTHS));

    const updated = await this.repo.updateVerification(organizationId, {
      verificationState: VerificationState.VERIFIED,
      verifiedUntil,
      suspensionReason: null,
    });
    await this.record(adminId, 'organization.verified', org, updated, ip);
    await this.notifyOwner(
      organizationId,
      NotificationKind.ORGANIZATION_DECISION,
      'Your organization is verified',
      'Your application has been approved. You may now publish needs and receive donations.',
    );
    return updated;
  }

  /** FR-021: reject a pending application; the reason is disclosed and audited. */
  async reject(
    organizationId: string,
    adminId: string,
    reason: string,
    ip?: string,
  ): Promise<Organization> {
    const org = await this.require(organizationId);
    this.ensureState(org, [VerificationState.PENDING]);
    const updated = await this.repo.updateVerification(organizationId, {
      verificationState: VerificationState.REJECTED,
    });
    await this.record(adminId, 'organization.rejected', org, updated, ip, reason);
    await this.notifyOwner(
      organizationId,
      NotificationKind.ORGANIZATION_DECISION,
      'Your application was not approved',
      `Your application was rejected. Reason: ${reason}`,
    );
    return updated;
  }

  /** FR-022: return a pending application for further documents; it stays PENDING. */
  async requestDocuments(
    organizationId: string,
    adminId: string,
    note: string,
    ip?: string,
  ): Promise<Organization> {
    const org = await this.require(organizationId);
    this.ensureState(org, [VerificationState.PENDING]);
    await this.repo.returnDocuments(organizationId, note, adminId);
    await this.record(adminId, 'organization.returned_for_documents', org, org, ip, note);
    await this.notifyOwner(
      organizationId,
      NotificationKind.ORGANIZATION_DECISION,
      'Further documents needed',
      `An administrator has asked for further documents: ${note}`,
    );
    return org;
  }

  /** FR-027: suspend a verified organization, withdrawing it from discovery. */
  async suspend(
    organizationId: string,
    adminId: string,
    reason: string,
    ip?: string,
  ): Promise<Organization> {
    const org = await this.require(organizationId);
    this.ensureState(org, [VerificationState.VERIFIED]);
    const updated = await this.repo.updateVerification(organizationId, {
      verificationState: VerificationState.SUSPENDED,
      suspensionReason: reason,
    });
    await this.record(adminId, 'organization.suspended', org, updated, ip, reason);
    await this.notifyOwner(
      organizationId,
      NotificationKind.ORGANIZATION_DECISION,
      'Your organization has been suspended',
      `Your organization has been suspended. Reason: ${reason}`,
    );
    return updated;
  }

  /** FR-028: reinstate a suspended organization. */
  async reinstate(organizationId: string, adminId: string, ip?: string): Promise<Organization> {
    const org = await this.require(organizationId);
    this.ensureState(org, [VerificationState.SUSPENDED]);
    const updated = await this.repo.updateVerification(organizationId, {
      verificationState: VerificationState.VERIFIED,
      suspensionReason: null,
    });
    await this.record(adminId, 'organization.reinstated', org, updated, ip);
    await this.notifyOwner(
      organizationId,
      NotificationKind.ORGANIZATION_DECISION,
      'Your organization is reinstated',
      'Your organization has been reinstated and is visible again.',
    );
    return updated;
  }

  /**
   * FR-029: move every verified organization whose validity has lapsed back to PENDING for
   * re-review (ADR 0003: the lapse is handled by the same review path as the first application),
   * auditing and notifying each. Invoked by the scheduled job; the actor is the job, so null.
   */
  async runRevalidationSweep(asOf = new Date()): Promise<number> {
    const expired = await this.repo.listExpired(asOf);
    for (const org of expired) {
      const updated = await this.repo.updateVerification(org.id, {
        verificationState: VerificationState.PENDING,
      });
      await this.record(null, 'organization.revalidation_due', org, updated);
      await this.notifyOwner(
        org.id,
        NotificationKind.ORGANIZATION_DECISION,
        'Revalidation due',
        'Your verification has lapsed. Please submit current documents to be re-verified.',
      );
    }
    return expired.length;
  }

  private async record(
    adminId: string | null,
    action: string,
    before: Organization,
    after: Organization,
    ip?: string,
    reason?: string,
  ): Promise<void> {
    await this.audit.record({
      actorId: adminId,
      action,
      targetType: 'organization',
      targetId: before.id,
      beforeValue: { verificationState: before.verificationState },
      afterValue: { verificationState: after.verificationState, ...(reason ? { reason } : {}) },
      ipAddress: ip ?? null,
    });
  }

  private async notifyOwner(
    organizationId: string,
    kind: NotificationKind,
    subject: string,
    body: string,
  ): Promise<void> {
    const owner = await this.repo.findOwnerUser(organizationId);
    if (!owner) return;
    await this.notifications.notify({
      recipientId: owner.userId,
      kind,
      payload: { subject, body },
      channels: owner.email
        ? [NotificationChannel.IN_APP, NotificationChannel.EMAIL]
        : [NotificationChannel.IN_APP],
      email: owner.email ? { to: owner.email, subject, body } : null,
    });
  }
}
