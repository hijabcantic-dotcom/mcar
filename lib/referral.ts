import type { Locale } from './types';

const referralPattern = /^[A-Z0-9][A-Z0-9_-]{1,31}$/;

export function resolveReferralCode(value: string | string[] | undefined): string {
  const first = Array.isArray(value) ? value[0] : value;
  const clean = (first ?? '').replace(/[\p{Cc}\p{Cf}]/gu, '').trim();
  if (/^[a-zA-Z0-9][a-zA-Z0-9_-]{1,31}$/.test(clean)) return clean.toUpperCase();

  const code = clean.normalize('NFKD')
    .replace(/\p{M}/gu, '')
    .replace(/[^a-zA-Z0-9_-]+/g, '-')
    .replace(/^[^a-zA-Z0-9]+|[-_]+$/g, '')
    .toUpperCase();
  return referralPattern.test(code) ? code : '';
}

export function buildReferralUrl(code: string, lang: Locale): string {
  const ref = resolveReferralCode(code);
  if (!ref) return '';
  const query = new URLSearchParams({
    ref,
    utm_source: 'dealer_referral',
    utm_medium: 'referral',
    utm_campaign: 'ref_' + ref,
  });
  if (lang !== 'th') query.set('lang', lang);
  return 'https://mechanichead.com/pilot?' + query;
}

const invitation = {
  th: 'ชวนโชว์รูมเพื่อนลองใช้ MCar Lead ฟรี 30 วัน เมื่อโชว์รูมที่ได้รับเชิญใช้งานจริงครบ 2 สัปดาห์ ทั้งสองโชว์รูมรับเพิ่มอีก 3 เดือนฟรี',
  en: 'Try MCar Lead free for 30 days at your showroom. After 2 weeks of active trial, both showrooms get 3 bonus months free.',
  zh: '邀请你的展厅免费试用 MCar Lead 30 天。受邀展厅实际使用满 2 周，两家展厅各获赠 3 个月。',
} satisfies Record<Locale, string>;

export function buildReferralShareMessage(lang: Locale, code: string): string {
  const url = buildReferralUrl(code, lang);
  return url ? invitation[lang] + '\n' + url : '';
}

export function referralCodeForDealership(dealership: string): string {
  const code = resolveReferralCode(dealership);
  if (code) return code;

  // Names without a short ASCII slug can still start with a consistent, editable code.
  let hash = 2166136261;
  for (const character of dealership.trim().normalize('NFKC').toLowerCase()) {
    hash = Math.imul(hash ^ character.codePointAt(0)!, 16777619);
  }
  return 'MCAR-' + (hash >>> 0).toString(36).toUpperCase();
}
