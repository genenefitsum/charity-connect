import { FollowSubjectType } from '@charity-connect/shared';
import { apiRequest } from './client';
import { ApiNeed, NeedWithProgress } from './discovery';

/** A follow as the API returns it. */
export interface ApiFollow {
  id: string;
  subjectType: FollowSubjectType;
  subjectId: string;
  createdAt: string;
}

/** The result of following a subject: the follow and how many others follow it. */
export interface FollowResult {
  follow: ApiFollow;
  followerCount: number;
}

/** A volunteer opportunity as the feed presents it. */
export interface ApiOpportunity {
  id: string;
  title: string;
  description: string;
  location: string;
  startsOn: string;
}

/** An impact report as the feed presents it. */
export interface ApiImpactReport {
  id: string;
  body: string;
  publishedAt: string;
  organization: { id: string; legalName: string };
}

/** One entry in the personalised feed (FR-040). Exactly one payload field is set per `type`. */
export interface FeedItem {
  type: 'NEED' | 'OPPORTUNITY' | 'IMPACT_REPORT';
  publishedAt: string;
  need?: NeedWithProgress;
  opportunity?: ApiOpportunity;
  impactReport?: ApiImpactReport;
}

/** FR-041, FR-042: follow an organization or a cause. Idempotent on the server. */
export function follow(
  token: string,
  subjectType: FollowSubjectType,
  subjectId: string,
): Promise<FollowResult> {
  return apiRequest<FollowResult>('/following', {
    method: 'POST',
    token,
    body: { subjectType, subjectId },
  });
}

/** FR-043: cease to follow a subject. */
export function unfollow(
  token: string,
  subjectType: FollowSubjectType,
  subjectId: string,
): Promise<{ removed: boolean }> {
  return apiRequest<{ removed: boolean }>(`/following/${subjectType}/${subjectId}`, {
    method: 'DELETE',
    token,
  });
}

/** FR-041, FR-042: the list of subjects a donor follows, optionally of one kind. */
export function fetchFollowing(
  token: string,
  subjectType?: FollowSubjectType,
): Promise<ApiFollow[]> {
  const q = subjectType ? `?subjectType=${subjectType}` : '';
  return apiRequest<ApiFollow[]>(`/following${q}`, { token });
}

/** FR-040: the signed-in donor's personalised feed. */
export function fetchFeed(token: string): Promise<FeedItem[]> {
  return apiRequest<FeedItem[]>('/discovery/feed?pageSize=50', { token });
}

/** Re-exported so a screen importing the feed need not also reach into the discovery module. */
export type { ApiNeed };
