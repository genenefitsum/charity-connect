/**
 * The controlled vocabulary of the whole system, transcribed from the design chapter
 * (Chapter 4, data dictionary Tables 4.8 to 4.39).
 *
 * These are plain string enums so the same value crosses the wire, the database and the
 * clients unchanged: the member identifier equals its stored value equals the Prisma enum
 * member name. Do not import Prisma here: the database shape must never leak to clients.
 * The Prisma schema mirrors these names; a change here is a change there, and a migration.
 *
 * The specification writes the tokens in lower case in prose ("pending, verified, suspended
 * or rejected"); they are stored upper case so one constant serves every layer without a
 * translation step. The set of concepts is the specification's; only the casing differs.
 */

// --- Accounts and organizations ---------------------------------------------

/** Top-level kind of account. users.role. */
export enum UserRole {
  DONOR = 'DONOR',
  ORG_STAFF = 'ORG_STAFF',
  ADMINISTRATOR = 'ADMINISTRATOR',
}

/** Lifecycle state of an account. users.status. */
export enum AccountStatus {
  ACTIVE = 'ACTIVE',
  SUSPENDED = 'SUSPENDED',
  CLOSED = 'CLOSED',
}

/** Authority an account holds within its organization. organization_staff.staff_role. */
export enum StaffRole {
  OWNER = 'OWNER',
  OFFICER = 'OFFICER',
}

/** Kind of legal document lodged in support of verification. verification_documents.document_type. */
export enum DocumentType {
  LICENCE = 'LICENCE',
  TIN_CERTIFICATE = 'TIN_CERTIFICATE',
  BYLAW = 'BYLAW',
  RENEWAL = 'RENEWAL',
}

/** Outcome of an administrator's review of a document. verification_documents.review_state. */
export enum DocumentReviewState {
  AWAITING_REVIEW = 'AWAITING_REVIEW',
  ACCEPTED = 'ACCEPTED',
  REJECTED = 'REJECTED',
}

/** Standing of an organization. organizations.verification_state. */
export enum VerificationState {
  PENDING = 'PENDING',
  VERIFIED = 'VERIFIED',
  SUSPENDED = 'SUSPENDED',
  REJECTED = 'REJECTED',
}

/** How money reaches an organization. settlement_profiles.mode / monetary_details.settlement_mode. */
export enum SettlementMode {
  DIRECT = 'DIRECT',
  RECORDED = 'RECORDED',
  NON_MONETARY = 'NON_MONETARY',
}

/** Kind of declared payment channel. settlement_channels.channel_type / monetary_details.channel_type. */
export enum ChannelType {
  BANK = 'BANK',
  MOBILE_WALLET = 'MOBILE_WALLET',
  IN_PERSON = 'IN_PERSON',
}

// --- Needs and donations ----------------------------------------------------

/** What a need asks for. needs.need_type. */
export enum NeedType {
  MONEY = 'MONEY',
  GOODS = 'GOODS',
  BOTH = 'BOTH',
}

/** Lifecycle state of a need (Figure 4.4). needs.state. */
export enum NeedState {
  OPEN = 'OPEN',
  FULFILLED = 'FULFILLED',
  EXPIRED = 'EXPIRED',
  CLOSED = 'CLOSED',
  ARCHIVED = 'ARCHIVED',
}

/** What a donation consists of. donations.donation_type. */
export enum DonationType {
  MONEY = 'MONEY',
  GOODS = 'GOODS',
}

/** Lifecycle state of a donation (Figure 4.3). donations.state. */
export enum DonationState {
  INITIATED = 'INITIATED',
  PENDING_CONFIRMATION = 'PENDING_CONFIRMATION',
  CONFIRMED = 'CONFIRMED',
  UNCONFIRMED = 'UNCONFIRMED',
  DISPUTED = 'DISPUTED',
  CANCELLED = 'CANCELLED',
  FAILED = 'FAILED',
}

/** How goods change hands. pledge_lines.handover_method. */
export enum HandoverMethod {
  DROP_OFF = 'DROP_OFF',
  COLLECTION = 'COLLECTION',
}

/** State of a provider settlement attempt. payment_transactions.state. */
export enum TransactionState {
  PENDING = 'PENDING',
  SUCCEEDED = 'SUCCEEDED',
  FAILED = 'FAILED',
  REVERSED = 'REVERSED',
}

/** Cadence of a standing instruction. recurring_donations.interval_unit. */
export enum IntervalUnit {
  WEEKLY = 'WEEKLY',
  MONTHLY = 'MONTHLY',
  QUARTERLY = 'QUARTERLY',
  ANNUAL = 'ANNUAL',
}

/** State of a standing instruction. recurring_donations.state. */
export enum RecurringDonationState {
  ACTIVE = 'ACTIVE',
  PAUSED = 'PAUSED',
  CANCELLED = 'CANCELLED',
}

// --- Volunteering and published content -------------------------------------

/** State of a volunteer opportunity. volunteer_opportunities.state. */
export enum OpportunityState {
  OPEN = 'OPEN',
  CLOSED = 'CLOSED',
  CANCELLED = 'CANCELLED',
}

/** State of a volunteer application. volunteer_applications.state. */
export enum ApplicationState {
  APPLIED = 'APPLIED',
  ACCEPTED = 'ACCEPTED',
  DECLINED = 'DECLINED',
  WITHDRAWN = 'WITHDRAWN',
  COMPLETED = 'COMPLETED',
}

/** State of a logged session of volunteer hours. volunteer_hour_logs.state. */
export enum HourLogState {
  LOGGED = 'LOGGED',
  RETURNED = 'RETURNED',
  CONFIRMED = 'CONFIRMED',
}

/** Kind of organization post. posts.post_type. */
export enum PostType {
  PROGRESS_UPDATE = 'PROGRESS_UPDATE',
  IMPACT_REPORT = 'IMPACT_REPORT',
}

/** Who may see a post. posts.visibility. */
export enum Visibility {
  PUBLIC = 'PUBLIC',
  DONORS_ONLY = 'DONORS_ONLY',
}

/** Lifecycle state of a post. posts.state. */
export enum PostState {
  PUBLISHED = 'PUBLISHED',
  HIDDEN = 'HIDDEN',
  REMOVED = 'REMOVED',
}

/** Kind of post attachment. post_media.media_type. */
export enum MediaType {
  IMAGE = 'IMAGE',
  DOCUMENT = 'DOCUMENT',
}

/** Moderation standing of a single comment. comments.moderation_state. */
export enum ModerationState {
  VISIBLE = 'VISIBLE',
  FLAGGED = 'FLAGGED',
  HIDDEN = 'HIDDEN',
}

// --- Engagement, notification and governance --------------------------------

/** Kind of subject a follow points at. follows.subject_type. */
export enum FollowSubjectType {
  ORGANIZATION = 'ORGANIZATION',
  DONOR = 'DONOR',
  CATEGORY = 'CATEGORY',
}

/** How loudly a follower wishes to be told. follows.alert_level. */
export enum AlertLevel {
  ALL = 'ALL',
  IMPORTANT = 'IMPORTANT',
  NONE = 'NONE',
}

/** State of a donation circle. donation_circles.state. */
export enum CircleState {
  OPEN = 'OPEN',
  CLOSED = 'CLOSED',
  ARCHIVED = 'ARCHIVED',
}

/** Authority a member holds within a circle. circle_memberships.circle_role. */
export enum CircleRole {
  ORGANISER = 'ORGANISER',
  MEMBER = 'MEMBER',
}

/** Kind of subject a share card depicts. share_cards.subject_type. */
export enum ShareSubjectType {
  POST = 'POST',
  DONATION = 'DONATION',
  CERTIFICATE = 'CERTIFICATE',
  CIRCLE = 'CIRCLE',
}

/** How often an account receives a digest. notification_preferences.digest_frequency. */
export enum DigestFrequency {
  OFF = 'OFF',
  DAILY = 'DAILY',
  WEEKLY = 'WEEKLY',
}

/**
 * Kind of notification. notifications.kind.
 *
 * ORGANIZATION_DECISION is not in Table 4.37: the dictionary enumerates donor- and
 * volunteer-facing kinds only, but FR-024 requires an in-app notice of a verification outcome,
 * which needs a kind. Added here and in the schema (ADR 0003), recorded as a divergence.
 */
export enum NotificationKind {
  DONATION_CONFIRMED = 'DONATION_CONFIRMED',
  NEED_PUBLISHED = 'NEED_PUBLISHED',
  HOURS_CONFIRMED = 'HOURS_CONFIRMED',
  FOLLOW_UP_REMINDER = 'FOLLOW_UP_REMINDER',
  DEDICATION_ANNIVERSARY = 'DEDICATION_ANNIVERSARY',
  DIGEST = 'DIGEST',
  ORGANIZATION_DECISION = 'ORGANIZATION_DECISION',
  IMPACT_PUBLISHED = 'IMPACT_PUBLISHED',
}

/** Channel a notification was carried on. notifications.channel. */
export enum NotificationChannel {
  PUSH = 'PUSH',
  SMS = 'SMS',
  EMAIL = 'EMAIL',
  IN_APP = 'IN_APP',
}

/** Kind of object a moderation report targets. moderation_reports.target_type. */
export enum ModerationTargetType {
  ORGANIZATION = 'ORGANIZATION',
  NEED = 'NEED',
  POST = 'POST',
  COMMENT = 'COMMENT',
}

/** Reason a concern was raised. moderation_reports.reason. */
export enum ReportReason {
  MISLEADING = 'MISLEADING',
  OFFENSIVE = 'OFFENSIVE',
  DUPLICATE = 'DUPLICATE',
  FRAUD_SUSPECTED = 'FRAUD_SUSPECTED',
  OTHER = 'OTHER',
}

/** Disposal of a concern. moderation_reports.state. */
export enum ReportState {
  OPEN = 'OPEN',
  UPHELD = 'UPHELD',
  DISMISSED = 'DISMISSED',
}
