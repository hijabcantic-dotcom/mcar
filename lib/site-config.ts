type SiteEnv = Partial<Record<
  'CRM_SUPPORT_LINE_URL' | 'CRM_SUPPORT_EMAIL' | 'CRM_GA_MEASUREMENT_ID' | 'CRM_GSC_VERIFICATION', string
>>;

export function isEmailAddress(value: string): boolean {
  return value.length <= 254 && /^[^\s<>@]+@[^\s<>@]+\.[^\s<>@]+$/.test(value);
}

export function getPublicSiteConfig(env: SiteEnv | NodeJS.ProcessEnv = process.env) {
  const lineUrl = env.CRM_SUPPORT_LINE_URL?.trim() ?? '';
  const supportEmail = env.CRM_SUPPORT_EMAIL?.trim() ?? '';
  const gaId = env.CRM_GA_MEASUREMENT_ID?.trim() ?? '';
  const gscVerification = env.CRM_GSC_VERIFICATION?.trim() ?? '';
  let validLineUrl = false;
  try {
    const url = new URL(lineUrl);
    validLineUrl = /^https:\/\/[^/]/i.test(lineUrl) && !/[\s\\\u0000-\u001f\u007f]/.test(lineUrl) &&
      url.protocol === 'https:' && !url.username && !url.password &&
      (url.hostname === 'line.me' || url.hostname === 'lin.ee');
  } catch {
    // Invalid or unset LINE links are omitted.
  }

  return {
    lineUrl: validLineUrl ? lineUrl : '',
    supportEmail: isEmailAddress(supportEmail) ? supportEmail : 'hijabcantic@gmail.com',
    gaId: /^G-[A-Z0-9]{4,20}$/.test(gaId) ? gaId : '',
    gscVerification: /^[A-Za-z0-9_-]{16,128}$/.test(gscVerification) ? gscVerification : '',
  };
}
