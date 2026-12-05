import { isIP } from 'node:net';
import type { PilotApplication } from './recruitment-server';

export type NotifyWebhookEnv = { CRM_NOTIFY_WEBHOOK_URL?: string };
export type NotifyWebhookSummary = Pick<PilotApplication,
  'requestId' | 'dealership' | 'contactName' | 'email' | 'phone' | 'goal' | 'locale'
  | 'utmSource' | 'utmMedium' | 'utmCampaign'
> & { type: 'pilot_application' | 'web_inquiry' };

export function validateNotifyWebhookUrl(value: unknown): boolean {
  if (typeof value !== 'string' || !value.startsWith('https://') || /[\s\\#\u0000-\u001f\u007f]/u.test(value)) return false;
  const authority = value.slice(8).split(/[/?]/, 1)[0];
  if (!authority || authority.includes('@')) return false;
  try {
    const url = new URL(value);
    if (url.protocol !== 'https:' || url.username || url.password) return false;
    const host = url.hostname.replace(/\.$/, '').toLowerCase();
    const ip = host.replace(/^\[|\]$/g, '');
    if (isIP(ip) === 6) {
      const prefix = Number.parseInt(ip.split(':')[0], 16);
      // Global unicast only. Exclude transition and non-public special-use blocks.
      return prefix >= 0x2000 && prefix <= 0x3fff
        && !/^(?:2002:|2001:(?:[0-9a-f]{1,2}:|1[0-9a-f]{2}:|db8:)|3fff:)/.test(ip);
    }
    if (isIP(ip) === 4) {
      const [a, b, c] = ip.split('.').map(Number);
      return a > 0 && a < 224 && a !== 10 && a !== 127
        && !(a === 100 && b >= 64 && b <= 127)
        && !(a === 169 && b === 254) && !(a === 172 && b >= 16 && b <= 31)
        && !(a === 192 && (b === 168 || (b === 0 && (c === 0 || c === 2)) || (b === 88 && c === 99)))
        && !(a === 198 && (b === 18 || b === 19 || (b === 51 && c === 100)))
        && !(a === 203 && b === 0 && c === 113);
    }
    return /^(?=.{1,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(host)
      && !/\.(?:localhost|localdomain|local|internal|home\.arpa)$/.test(host);
  } catch {
    return false;
  }
}

export function buildNotifyWebhookPayload(url: string, summary: NotifyWebhookSummary) {
  const title = summary.type === 'web_inquiry' ? 'New web inquiry' : 'New pilot application';
  const text = [
    `MCar Lead · ${title}`, `Reference: ${summary.requestId.slice(0, 8).toUpperCase()}`,
    `Dealership: ${summary.dealership}`, `Contact: ${summary.contactName} <${summary.email}>`,
    summary.phone && `Phone / LINE ID: ${summary.phone}`,
    summary.goal && `Message: ${summary.goal}`, `Language: ${summary.locale}`,
    (summary.utmSource || summary.utmMedium || summary.utmCampaign)
      && `Source: ${[summary.utmSource, summary.utmMedium, summary.utmCampaign].filter(Boolean).join(' / ')}`,
  ].filter(Boolean).join('\n');
  const host = new URL(url).hostname.replace(/\.$/, '');
  if (host === 'open.feishu.cn' || host === 'open.larksuite.com') return { msg_type: 'text', content: { text } };
  if (host === 'qyapi.weixin.qq.com') return { msgtype: 'text', text: { content: text } };
  const slack = host === 'hooks.slack.com' || host === 'hooks.slack-gov.com';
  return {
    text: slack ? text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;') : text,
    content: text,
    source: 'mcar-lead',
    event: summary.type,
    reference: summary.requestId,
    allowed_mentions: { parse: [] },
  };
}

export async function sendNotifyWebhook(env: NotifyWebhookEnv, summary: NotifyWebhookSummary, fetcher: typeof fetch = fetch) {
  const url = env.CRM_NOTIFY_WEBHOOK_URL;
  if (!url || !validateNotifyWebhookUrl(url)) return false;
  try {
    const response = await fetcher(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(buildNotifyWebhookPayload(url, summary)),
      redirect: 'error',
      signal: AbortSignal.timeout(5000),
    });
    return response.ok;
  } catch {
    return false;
  }
}
