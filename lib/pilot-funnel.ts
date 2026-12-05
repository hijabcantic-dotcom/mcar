export const pilotFunnelEvents = [
  'pilot_view',
  'pilot_video_play',
  'pilot_cta_click',
  'pilot_line_click',
  'pilot_form_start',
  'pilot_submit_success',
  'demo_view',
  'quote_png_download',
  'inquiry_submit_success',
] as const;

export type PilotFunnelEvent = typeof pilotFunnelEvents[number];

export function isPilotFunnelEvent(value: unknown): value is PilotFunnelEvent {
  return typeof value === 'string' && pilotFunnelEvents.some(event => event === value);
}

export function isPilotUtmSource(value: unknown): value is string {
  return typeof value === 'string' && /^[a-zA-Z0-9._-]{1,64}$/.test(value) && value === value.trim();
}

export type PilotFunnel = {
  days: number;
  totals: Record<PilotFunnelEvent, number>;
  bySource: {source: string; views: number; starts: number; submits: number; lineClicks: number}[];
};
