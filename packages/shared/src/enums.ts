/**
 * The controlled vocabulary of the whole system, taken from the design chapter (Chapter 4).
 *
 * Only `UserRole` and `AccountStatus` are populated now — they are needed by the
 * authentication spine. Every other enum carries a short placeholder set and a
 * `// TODO: populate from Chapter 4` marker; the real members arrive with their module.
 *
 * These are plain string enums so the same values cross the wire, the database and the
 * clients unchanged. Do not import Prisma here: the database shape must never leak to clients.
 */

/** Top-level kind of account. */
export enum UserRole {
  DONOR = 'DONOR',
  ORG_STAFF = 'ORG_STAFF',
  ADMINISTRATOR = 'ADMINISTRATOR',
}

/** Lifecycle state of an account. */
export enum AccountStatus {
  ACTIVE = 'ACTIVE',
  SUSPENDED = 'SUSPENDED',
  CLOSED = 'CLOSED',
}

// TODO: populate from Chapter 4
export enum StaffRole {
  PLACEHOLDER = 'PLACEHOLDER',
}

// TODO: populate from Chapter 4
export enum DocumentType {
  PLACEHOLDER = 'PLACEHOLDER',
}

// TODO: populate from Chapter 4
export enum VerificationState {
  PLACEHOLDER = 'PLACEHOLDER',
}

// TODO: populate from Chapter 4
export enum SettlementMode {
  PLACEHOLDER = 'PLACEHOLDER',
}

// TODO: populate from Chapter 4
export enum ChannelType {
  PLACEHOLDER = 'PLACEHOLDER',
}

// TODO: populate from Chapter 4
export enum NeedType {
  PLACEHOLDER = 'PLACEHOLDER',
}

// TODO: populate from Chapter 4
export enum NeedState {
  PLACEHOLDER = 'PLACEHOLDER',
}

// TODO: populate from Chapter 4
export enum DonationType {
  PLACEHOLDER = 'PLACEHOLDER',
}

// TODO: populate from Chapter 4
export enum DonationState {
  PLACEHOLDER = 'PLACEHOLDER',
}

// TODO: populate from Chapter 4
export enum HandoverMethod {
  PLACEHOLDER = 'PLACEHOLDER',
}

// TODO: populate from Chapter 4
export enum TransactionState {
  PLACEHOLDER = 'PLACEHOLDER',
}

// TODO: populate from Chapter 4
export enum IntervalUnit {
  PLACEHOLDER = 'PLACEHOLDER',
}

// TODO: populate from Chapter 4
export enum OpportunityState {
  PLACEHOLDER = 'PLACEHOLDER',
}

// TODO: populate from Chapter 4
export enum ApplicationState {
  PLACEHOLDER = 'PLACEHOLDER',
}

// TODO: populate from Chapter 4
export enum HourLogState {
  PLACEHOLDER = 'PLACEHOLDER',
}

// TODO: populate from Chapter 4
export enum PostType {
  PLACEHOLDER = 'PLACEHOLDER',
}

// TODO: populate from Chapter 4
export enum Visibility {
  PLACEHOLDER = 'PLACEHOLDER',
}

// TODO: populate from Chapter 4
export enum MediaType {
  PLACEHOLDER = 'PLACEHOLDER',
}

// TODO: populate from Chapter 4
export enum ModerationState {
  PLACEHOLDER = 'PLACEHOLDER',
}

// TODO: populate from Chapter 4
export enum AlertLevel {
  PLACEHOLDER = 'PLACEHOLDER',
}

// TODO: populate from Chapter 4
export enum SubjectType {
  PLACEHOLDER = 'PLACEHOLDER',
}

// TODO: populate from Chapter 4
export enum CircleRole {
  PLACEHOLDER = 'PLACEHOLDER',
}

// TODO: populate from Chapter 4
export enum NotificationKind {
  PLACEHOLDER = 'PLACEHOLDER',
}

// TODO: populate from Chapter 4
export enum NotificationChannel {
  PLACEHOLDER = 'PLACEHOLDER',
}

// TODO: populate from Chapter 4
export enum ReportReason {
  PLACEHOLDER = 'PLACEHOLDER',
}

// TODO: populate from Chapter 4
export enum ReportState {
  PLACEHOLDER = 'PLACEHOLDER',
}
