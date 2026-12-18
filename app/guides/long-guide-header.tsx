'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import type { LongGuideMeta } from '../../lib/long-guides-registry';
import type { Locale } from '../../lib/types';
import { SiteHeader } from '../site-shared';
import { guideLanguageTags, guideLocales } from './guides-paths';

const notices = {
  th: {
    message: 'คู่มือนี้ยังไม่มีฉบับภาษาไทย คุณสามารถอ่านต้นฉบับได้ในภาษาต่อไปนี้',
    languages: { th: 'ภาษาไทย', en: 'ภาษาอังกฤษ', zh: 'ภาษาจีน' },
    hub: 'ดูคู่มือภาษาไทยทั้งหมด',
    close: 'ปิดแถบแจ้งเตือน',
  },
  en: {
    message: 'This guide is not yet available in English. You can read it in',
    languages: { th: 'Thai', en: 'English', zh: 'Simplified Chinese' },
    hub: 'Browse guides in English',
    close: 'Dismiss notice',
  },
  zh: {
    message: '这篇指南暂未推出中文版，你可以阅读以下版本',
    languages: { th: '泰语版', en: '英文版', zh: '中文版' },
    hub: '查看全部中文指南',
    close: '关闭提示',
  },
};

type HeaderProps = {
  articleLang: Locale;
  editions?: LongGuideMeta['editions'];
};

export default function LongGuideHeader({ articleLang, editions }: HeaderProps) {
  const router = useRouter();
  const [noticeLang, setNoticeLang] = useState<Locale | null>(null);

  useEffect(() => {
    document.documentElement.lang = articleLang === 'zh' ? 'zh-CN' : articleLang;
  }, [articleLang]);

  const handleChange = (next: Locale) => {
    try {
      localStorage.setItem('siam-language', next);
    } catch {}
    const slug = editions?.[next];
    if (slug) {
      setNoticeLang(null);
      router.push(`/guides/${slug}`);
    } else {
      setNoticeLang(next === articleLang ? null : next);
    }
  };

  return (
    <>
      <SiteHeader lang={articleLang} onChange={handleChange} contentNav="guides" />
      {noticeLang && (
        <div className="long-guide-notice-banner" lang={guideLanguageTags[noticeLang]} role="status">
          <div className="long-guide-notice-banner-inner">
            <p>
              {notices[noticeLang].message}{' '}
              {guideLocales
                .filter((locale) => Boolean(editions?.[locale]) || locale === articleLang)
                .map((locale, index) => {
                  const slug = editions?.[locale];
                  const name = notices[noticeLang].languages[locale];
                  const sep = index > 0 ? (noticeLang === 'zh' ? '、' : ', ') : null;
                  if (!slug) {
                    return (
                      <span key={locale}>
                        {sep}
                        <strong>{name}</strong>
                      </span>
                    );
                  }
                  return (
                    <span key={locale}>
                      {sep}
                      <a className="site-text-link" hrefLang={guideLanguageTags[locale]} href={`/guides/${slug}`}>{name}</a>
                    </span>
                  );
                })}
              {' · '}
              <a className="site-text-link" href={`/guides?lang=${noticeLang}`}>{notices[noticeLang].hub}</a>
            </p>
            <button
              type="button"
              className="long-guide-notice-close"
              onClick={() => setNoticeLang(null)}
              aria-label={notices[noticeLang].close}
            >
              ×
            </button>
          </div>
        </div>
      )}
    </>
  );
}
