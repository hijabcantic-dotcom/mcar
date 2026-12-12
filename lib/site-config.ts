type SiteEnv = Partial<Record<
  | 'CRM_SUPPORT_LINE_URL'
  | 'CRM_SUPPORT_EMAIL'
  | 'CRM_GA_MEASUREMENT_ID'
  | 'CRM_GTM_ID'
  | 'CRM_GSC_VERIFICATION'
  | 'CRM_META_PIXEL_ID'
  | 'CRM_LINE_TAG_ID',
  string
>>;

export function isEmailAddress(value: string): boolean {
  return value.length <= 254 && /^[^\s<>@]+@[^\s<>@]+\.[^\s<>@]+$/.test(value);
}

export function getPublicSiteConfig(env: SiteEnv | NodeJS.ProcessEnv = process.env) {
  const lineUrl = env.CRM_SUPPORT_LINE_URL?.trim() ?? '';
  const supportEmail = env.CRM_SUPPORT_EMAIL?.trim() ?? '';
  const gaId = env.CRM_GA_MEASUREMENT_ID?.trim() ?? '';
  const gtmId = env.CRM_GTM_ID?.trim() ?? '';
  const gscVerification = env.CRM_GSC_VERIFICATION?.trim() ?? '';
  const metaPixelId = env.CRM_META_PIXEL_ID?.trim() ?? '';
  const lineTagId = env.CRM_LINE_TAG_ID?.trim() ?? '';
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
    gtmId: /^GTM-[A-Z0-9]{4,20}$/.test(gtmId) ? gtmId : '',
    gscVerification: /^[A-Za-z0-9_-]{16,128}$/.test(gscVerification) ? gscVerification : '',
    metaPixelId: /^[0-9]{8,20}$/.test(metaPixelId) ? metaPixelId : '',
    lineTagId: /^[a-f0-9-]{8,64}$/i.test(lineTagId) ? lineTagId : '',
  };
}
