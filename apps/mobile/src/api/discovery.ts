import { NeedType } from '@charity-connect/shared';
import { apiRequest } from './client';

/** An organization as the discovery endpoints present it. */
export interface ApiOrganization {
  id: string;
  legalName: string;
  tradeName: string | null;
  city: string | null;
  region: string | null;
  verifiedUntil: string | null;
}

/** A cause category, carrying both languages so the UI shows the one the locale asks for. */
export interface ApiCategory {
  id: number;
  nameEn: string;
  nameAm: string;
  iconKey: string;
}

/** A need as presented in discovery, with its organization and category. */
export interface ApiNeed {
  id: string;
  title: string;
  description: string;
  needType: NeedType;
  deadline: string | null;
  organization: ApiOrganization;
  category: ApiCategory;
}

/** A discovered need with its confirmed progress made explicit (FR-039). Amounts are strings. */
export interface NeedWithProgress {
  need: ApiNeed;
  confirmedAmount: string;
  targetAmount: string | null;
  remainingAmount: string | null;
}

/** Filters a donor may apply to the open-needs feed (FR-035, FR-036, FR-037). */
export interface NeedQuery {
  q?: string;
  categoryId?: number;
  region?: string;
  city?: string;
  needType?: NeedType;
  sort?: 'recent' | 'closing' | 'proximity';
  near?: string;
  pageSize?: number;
}

function toQueryString(query: NeedQuery): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined && value !== null && `${value}` !== '') {
      params.append(key, `${value}`);
    }
  }
  const s = params.toString();
  return s ? `?${s}` : '';
}

/** FR-034 to FR-039: the public open-needs feed. No token: a guest may browse (FR-001). */
export function fetchNeeds(query: NeedQuery = {}): Promise<NeedWithProgress[]> {
  return apiRequest<NeedWithProgress[]>(`/discovery/needs${toQueryString(query)}`);
}
