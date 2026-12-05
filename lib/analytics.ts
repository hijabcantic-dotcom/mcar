import { isPilotFunnelEvent, isPilotUtmSource } from './pilot-funnel';

import { resolveReferralCode } from './referral';

const attributionKey = 'mcar-utm-v1';
const utmKeys = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'] as const;
type Attribution = Partial<Record<typeof utmKeys[number], string>>;
type EventPayload = Record<string, string | number | boolean>;

export function captureAttribution() {
  if (typeof window === 'undefined') return;
  try {
    const params = new URLSearchParams(window.location.search);
    const attribution: Attribution = {};
    for (const key of utmKeys) {
      const value = params.get(key);
      if (value) attribution[key] = value;
    }
    const referralCode = resolveReferralCode(params.getAll('ref'));
    if (referralCode) {
      const referralCampaign = 'ref_' + referralCode;
      if (!attribution.utm_source) {
        attribution.utm_source = 'dealer_referral';
        attribution.utm_medium = 'referral';
        attribution.utm_campaign = referralCampaign;
      } else {
        attribution.utm_campaign ||= referralCampaign;
      }
    }
    if (Object.keys(attribution).length) {
      window.sessionStorage.setItem(attributionKey, JSON.stringify(attribution));
    }
  } catch {
    // Tracking must not depend on browser storage being available.
  }
}

export function readAttribution(): Attribution {
  if (typeof window === 'undefined') return {};
  try {
    const stored = JSON.parse(window.sessionStorage.getItem(attributionKey) ?? '{}');
    const attribution: Attribution = {};
    for (const key of utmKeys) {
      if (typeof stored?.[key] === 'string') attribution[key] = stored[key];
    }
    return attribution;
  } catch {
    return {};
  }
}

export function trackEvent(name: string, payload?: EventPayload) {
  if (typeof window === 'undefined') return;
  const attribution = readAttribution();
  if (isPilotFunnelEvent(name)) {
    const utmSource = isPilotUtmSource(attribution.utm_source) ? attribution.utm_source : '';
    void fetch('/api/recruit/events', {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({event: name, lang: payload?.lang || 'th', utmSource}),
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
      keepalive: true,
    }).catch(() => {});
  }
  const properties = {...payload, ...attribution};
  window.dispatchEvent(new CustomEvent('mcar:analytics', {detail: {name, ...properties}}));
  const analytics = window as Window & {
    gtag?: (action: 'event', name: string, properties: EventPayload) => void;
    fbq?: (action: 'track' | 'trackCustom', name: string, properties?: EventPayload) => void;
    _lt?: (action: 'send', type: 'cv', payload: {type: string}, ids?: string[]) => void;
    __mcarLineTagId?: string;
  };
  try {
    if (typeof analytics.gtag === 'function') analytics.gtag('event', name, properties);
  } catch {
    // An existing integration must not interrupt the application flow.
  }
  try {
    if (typeof analytics.fbq === 'function') {
      if (name === 'pilot_submit_success') analytics.fbq('track', 'Lead', properties);
      else if (name === 'pilot_line_click') analytics.fbq('track', 'Contact', properties);
      else if (name === 'pilot_form_start' || name === 'pilot_video_play') {
        analytics.fbq('trackCustom', name, properties);
      }
    }
  } catch {
    // Ignore third-party pixel errors.
  }
  try {
    if (typeof analytics._lt === 'function') {
      const ids = analytics.__mcarLineTagId ? [analytics.__mcarLineTagId] : undefined;
      if (name === 'pilot_submit_success') analytics._lt('send', 'cv', {type: 'Lead'}, ids);
      else if (name === 'pilot_line_click') analytics._lt('send', 'cv', {type: 'Contact'}, ids);
    }
  } catch {
    // Ignore third-party tag errors.
  }
}
