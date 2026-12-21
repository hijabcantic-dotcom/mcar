export const PUBLIC_SOCIAL_DEFAULTS = Object.freeze({
  lineUrl: 'https://line.me/ti/p/SaLf-kzz_r',
  facebookUrl: 'https://www.facebook.com/profile.php?id=100094296596299',
  supportEmail: 'hello@mechanichead.com',
} as const);

type SiteEnv = Partial<Record<
  | 'CRM_SUPPORT_LINE_URL'
  | 'CRM_SUPPORT_FACEBOOK_URL'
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

function validatedSocialUrl(value: string, hosts: readonly string[]): string {
  if (!/^https:\/\/[^/]/i.test(value) || /[\s\\\u0000-\u001f\u007f]/.test(value)) return '';
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !url.username && !url.password && hosts.includes(url.hostname)
      ? value : '';
  } catch {
    return '';
  }
}

function validatedContacts(env: SiteEnv | NodeJS.ProcessEnv, fallbackEmail: string) {
  const lineUrl = env.CRM_SUPPORT_LINE_URL?.trim() ?? '';
  const facebookUrl = env.CRM_SUPPORT_FACEBOOK_URL ?? '';
  const supportEmail = env.CRM_SUPPORT_EMAIL?.trim() ?? '';
  return {
    lineUrl: validatedSocialUrl(lineUrl, ['line.me', 'lin.ee']),
    facebookUrl: /[\u0080-\u009f]/.test(facebookUrl) ? '' :
      validatedSocialUrl(facebookUrl, ['facebook.com', 'www.facebook.com', 'm.facebook.com', 'fb.com']),
    supportEmail: isEmailAddress(supportEmail) ? supportEmail : fallbackEmail,
  };
}

// Public pages use the brand mailbox without changing the mail service's fallback.
export function getPublicPageContacts(env: SiteEnv | NodeJS.ProcessEnv = process.env) {
  return validatedContacts(env, PUBLIC_SOCIAL_DEFAULTS.supportEmail);
}

export function getPublicSiteConfig(env: SiteEnv | NodeJS.ProcessEnv = process.env) {
  const gaId = env.CRM_GA_MEASUREMENT_ID?.trim() ?? '';
  const gtmId = env.CRM_GTM_ID?.trim() ?? '';
  const gscVerification = env.CRM_GSC_VERIFICATION?.trim() ?? '';
  const metaPixelId = env.CRM_META_PIXEL_ID?.trim() ?? '';
  const lineTagId = env.CRM_LINE_TAG_ID?.trim() ?? '';

  return {
    ...validatedContacts(env, 'hijabcantic@gmail.com'),
    gaId: /^G-[A-Z0-9]{4,20}$/.test(gaId) ? gaId : '',
    gtmId: /^GTM-[A-Z0-9]{4,20}$/.test(gtmId) ? gtmId : '',
    gscVerification: /^[A-Za-z0-9_-]{16,128}$/.test(gscVerification) ? gscVerification : '',
    metaPixelId: /^[0-9]{8,20}$/.test(metaPixelId) ? metaPixelId : '',
    lineTagId: /^[a-f0-9-]{8,64}$/i.test(lineTagId) ? lineTagId : '',
  };
}
