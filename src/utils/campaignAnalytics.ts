import { CampaignEventRecord, CampaignEventType } from '../types/nesma';

const SESSION_ATTR_KEY = 'nesma_utm_attribution_v1';
const SESSION_SENT_KEY = 'nesma_utm_sent_events_v1';
const LOCAL_EVENTS_KEY = 'nesma_local_campaign_events_v1';

export interface ActiveAttributionContext {
  sessionKey: string;
  utmSource: string;
  utmMedium: string;
  utmCampaign: string;
  landingTarget: string;
  referrerHost: string;
}

function sanitizeTag(raw: string | null | undefined, fallback: string, maxLen = 60): string {
  const clean = (raw || '').trim().replace(/[^\w\-.\u0600-\u06FF]/g, '_');
  if (!clean) return fallback;
  return clean.slice(0, maxLen);
}

function getSafeReferrerHost(): string {
  if (typeof document === 'undefined' || !document.referrer) return 'direct';
  try {
    const url = new URL(document.referrer);
    if (typeof window !== 'undefined' && url.hostname === window.location.hostname) {
      return 'internal';
    }
    return url.hostname.slice(0, 100) || 'direct';
  } catch {
    return 'direct';
  }
}

export function initOrGetCampaignAttribution(): ActiveAttributionContext {
  const fallback: ActiveAttributionContext = {
    sessionKey: `sess_${Date.now()}_${Math.floor(Math.random() * 10000)}`,
    utmSource: 'direct',
    utmMedium: 'organic',
    utmCampaign: 'organic_browse',
    landingTarget: 'home',
    referrerHost: 'direct',
  };

  if (typeof window === 'undefined') return fallback;

  try {
    const params = new URLSearchParams(window.location.search);
    const hasUtmParams =
      params.has('utm_source') || params.has('utm_medium') || params.has('utm_campaign');

    const rawTopic = params.get('topic')?.trim();
    const rawTab = params.get('tab')?.trim();
    const landingTarget = rawTopic
      ? `topic:${rawTopic.slice(0, 40)}`
      : rawTab
      ? `tab:${rawTab.slice(0, 40)}`
      : 'home';

    const existingRaw = window.sessionStorage.getItem(SESSION_ATTR_KEY);
    if (existingRaw && !hasUtmParams) {
      return JSON.parse(existingRaw) as ActiveAttributionContext;
    }

    const existingSessionKey = existingRaw
      ? (JSON.parse(existingRaw) as ActiveAttributionContext).sessionKey
      : `sess_${Date.now()}_${Math.floor(Math.random() * 10000)}`;

    const referrerHost = getSafeReferrerHost();
    const inferredSource =
      params.get('utm_source') ||
      (referrerHost !== 'direct' && referrerHost !== 'internal' ? referrerHost : 'direct');
    const inferredMedium =
      params.get('utm_medium') ||
      (referrerHost !== 'direct' && referrerHost !== 'internal' ? 'referral' : 'organic');
    const inferredCampaign = params.get('utm_campaign') || (hasUtmParams ? 'campaign' : 'organic_browse');

    const ctx: ActiveAttributionContext = {
      sessionKey: existingSessionKey,
      utmSource: sanitizeTag(inferredSource, 'direct', 60),
      utmMedium: sanitizeTag(inferredMedium, 'organic', 60),
      utmCampaign: sanitizeTag(inferredCampaign, 'organic_browse', 80),
      landingTarget: sanitizeTag(landingTarget, 'home', 80),
      referrerHost: sanitizeTag(referrerHost, 'direct', 100),
    };

    window.sessionStorage.setItem(SESSION_ATTR_KEY, JSON.stringify(ctx));
    return ctx;
  } catch {
    return fallback;
  }
}

export function markSessionEventOnce(dedupeKey: string): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const raw = window.sessionStorage.getItem(SESSION_SENT_KEY);
    const sent: string[] = raw ? JSON.parse(raw) : [];
    if (sent.includes(dedupeKey)) return false;
    const next = [...sent.slice(-40), dedupeKey];
    window.sessionStorage.setItem(SESSION_SENT_KEY, JSON.stringify(next));
    return true;
  } catch {
    return true;
  }
}

export function appendLocalCampaignEvent(event: CampaignEventRecord): void {
  if (typeof window === 'undefined') return;
  try {
    const raw = window.localStorage.getItem(LOCAL_EVENTS_KEY);
    const list: CampaignEventRecord[] = raw ? JSON.parse(raw) : [];
    const next = [event, ...list.filter((e) => e.id !== event.id)].slice(0, 120);
    window.localStorage.setItem(LOCAL_EVENTS_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage errors
  }
}

export function loadLocalCampaignEvents(): CampaignEventRecord[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(LOCAL_EVENTS_KEY);
    return raw ? (JSON.parse(raw) as CampaignEventRecord[]) : [];
  } catch {
    return [];
  }
}

export function createCampaignEventPayload(
  eventType: CampaignEventType,
  topicId?: string
): CampaignEventRecord {
  const ctx = initOrGetCampaignAttribution();
  return {
    id: `ce_${Date.now()}_${Math.floor(Math.random() * 10000)}`,
    sessionKey: ctx.sessionKey,
    eventType,
    utmSource: ctx.utmSource,
    utmMedium: ctx.utmMedium,
    utmCampaign: ctx.utmCampaign,
    landingTarget: ctx.landingTarget,
    topicId: topicId ? topicId.slice(0, 80) : undefined,
    referrerHost: ctx.referrerHost,
    createdAt: new Date().toISOString(),
  };
}
