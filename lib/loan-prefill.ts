import type { Locale } from './types';

export function sanitizeQueryLabel(raw: string | string[] | undefined, maxLen = 80): string {
  const first = Array.isArray(raw) ? raw[0] : raw;
  if (typeof first !== 'string') return '';
  return first
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

export function buildBrandedLoanUrl(
  origin: string,
  path: string,
  options: { lang?: Locale; dealer?: string; model?: string } = {},
): string {
  const base = origin.replace(/\/+$/, '');
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  const params = new URLSearchParams();
  const dealer = sanitizeQueryLabel(options.dealer);
  const model = sanitizeQueryLabel(options.model);
  if (dealer) params.set('dealer', dealer);
  if (model) params.set('model', model);
  if (options.lang && options.lang !== 'th') params.set('lang', options.lang);
  const qs = params.toString();
  return `${base}${cleanPath}${qs ? `?${qs}` : ''}`;
}

function escapeHtmlAttr(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

const embedTitles: Record<Locale, string> = {
  th: 'เครื่องมือคำนวณค่างวดรถมือสอง (MCar Lead)',
  en: 'Thailand Car Loan & VAT Calculator (MCar Lead)',
  zh: '泰国车贷分期与 7% VAT 计算器（MCar Lead）',
};

const embedCredits: Record<Locale, string> = {
  th: 'เครื่องมือคำนวณค่างวดฟรีโดย MCar Lead',
  en: 'Free Thai car loan calculator by MCar Lead',
  zh: '由 MCar Lead 免费提供泰国车贷计算器',
};

export function buildLoanEmbedSnippet(
  origin: string,
  options: { lang: Locale; dealer?: string; modelSlug?: string },
): string {
  const base = origin.replace(/\/+$/, '');
  const params = new URLSearchParams();
  const dealer = sanitizeQueryLabel(options.dealer);
  if (dealer) params.set('dealer', dealer);
  if (options.modelSlug) params.set('model', options.modelSlug);
  if (options.lang !== 'th') params.set('lang', options.lang);
  const qs = params.toString();
  const src = `${base}/embed/loan-calculator${qs ? `?${qs}` : ''}`;
  const linkPath = options.modelSlug ? `/loan-calculator/${options.modelSlug}` : '/loan-calculator';
  const linkQs = options.lang !== 'th' ? `?lang=${options.lang}` : '';
  const href = `${base}${linkPath}${linkQs}`;
  const title = escapeHtmlAttr(embedTitles[options.lang]);
  const credit = escapeHtmlAttr(embedCredits[options.lang]);

  return [
    `<iframe src="${escapeHtmlAttr(src)}" title="${title}" width="100%" height="760" style="border:1px solid #e5e7eb;border-radius:16px;max-width:960px;" loading="lazy"></iframe>`,
    `<p style="font-size:12px;margin:6px 0 0;"><a href="${escapeHtmlAttr(href)}" target="_blank" rel="noopener">${credit}</a></p>`,
  ].join('\n');
}
