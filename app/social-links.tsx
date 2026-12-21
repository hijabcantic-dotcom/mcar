'use client';

import { createContext, useContext, type ReactNode } from 'react';
import { trackEvent } from '../lib/analytics';
import type { Locale } from '../lib/types';
import { FacebookIcon, LineIcon } from './social-icons';

type SocialUrls = { lineUrl?: string; facebookUrl?: string };
const SocialUrlContext = createContext<SocialUrls>({});

export function SocialUrlProvider({ children, ...urls }: SocialUrls & { children: ReactNode }) {
  return <SocialUrlContext value={urls}>{children}</SocialUrlContext>;
}

export function useSocialUrls(overrides: SocialUrls) {
  const configured = useContext(SocialUrlContext);
  return {
    lineUrl: overrides.lineUrl || configured.lineUrl,
    facebookUrl: overrides.facebookUrl || configured.facebookUrl,
  };
}

const labels = {
  th: { line: 'ติดต่อ MCar Lead ทาง LINE', facebook: 'ดูเพจ Facebook ของ MCar Lead' },
  en: { line: 'Contact MCar Lead on LINE', facebook: 'Visit MCar Lead on Facebook' },
  zh: { line: '通过 LINE 联系 MCar Lead', facebook: '访问 MCar Lead Facebook 主页' },
};

type SocialLinksProps = Required<SocialUrls> & {
  lang: Locale;
  placement: 'footer' | 'inquiry_dialog';
  onLineClick?: () => void;
};

export function SocialLinks({ lang, placement, lineUrl, facebookUrl, onLineClick }: SocialLinksProps) {
  const linkClass = placement === 'footer' ? 'site-footer-social-link' : 'inquiry-social-link';
  return (
    <>
      <a className={`${linkClass} is-line`} href={lineUrl} target="_blank" rel="noopener noreferrer"
        aria-label={labels[lang].line} onClick={() => {
          onLineClick?.();
          trackEvent('social_click', { channel: 'line', placement, lang });
        }}>
        <LineIcon />LINE
      </a>
      <a className={`${linkClass} is-facebook`} href={facebookUrl} target="_blank" rel="noopener noreferrer"
        aria-label={labels[lang].facebook}
        onClick={() => trackEvent('social_click', { channel: 'facebook', placement, lang })}>
        <FacebookIcon />Facebook
      </a>
    </>
  );
}
