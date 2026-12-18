'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import type { Locale } from '../../lib/types';
import { SiteHeader } from '../site-shared';

export default function LongGuideHeader({
  articleLang,
  pairedHref,
  pairedLang,
}: {
  articleLang: 'en' | 'th';
  pairedHref?: string;
  pairedLang?: 'en' | 'th';
}) {
  const router = useRouter();
  const [noticeLang, setNoticeLang] = useState<Locale | null>(null);

  useEffect(() => {
    document.documentElement.lang = articleLang;
  }, [articleLang]);

  const handleChange = (next: Locale) => {
    try {
      localStorage.setItem('siam-language', next);
    } catch {}
    if (pairedHref && pairedLang && next === pairedLang) {
      setNoticeLang(null);
      router.push(pairedHref);
      return;
    }
    if (next !== articleLang) {
      setNoticeLang(next);
      return;
    }
    setNoticeLang(null);
  };

  return (
    <>
      <SiteHeader lang={articleLang} onChange={handleChange} contentNav="guides" />
      {noticeLang && (
        <div className="long-guide-zh-banner" role="status">
          <div className="long-guide-zh-banner-inner">
            {noticeLang === 'zh' ? (
              <p>
                这篇深度指南当前提供<strong>{articleLang === 'th' ? '泰语全文' : '英文全文'}</strong>
                {pairedHref && pairedLang ? (
                  <>
                    与
                    <a className="site-text-link" href={pairedHref}>
                      {pairedLang === 'th' ? '泰语全文' : '英文全文'}
                    </a>
                  </>
                ) : null}
                ，暂未推出中文版。你也可以查看中文版
                <a className="site-text-link" href="/compare?lang=zh">产品对比</a>
                与
                <a className="site-text-link" href="/guides?lang=zh">指南中心</a>
                。
              </p>
            ) : noticeLang === 'en' ? (
              <p>
                This in-depth guide is written in <strong>Thai</strong> for local used-car showrooms. You can browse English guides in the
                <a className="site-text-link" href="/guides?lang=en">Guides Hub</a>
                or read our
                <a className="site-text-link" href="/guides/used-car-dealer-crm">English Used-Car CRM Buyer Guide</a>.
              </p>
            ) : (
              <p>
                บทความเจาะลึกฉบับนี้จัดทำเป็น<strong>ภาษาอังกฤษ</strong> คุณสามารถอ่านคู่มือภาษาไทยทั้งหมดได้ที่
                <a className="site-text-link" href="/guides">ศูนย์รวมคู่มือเต็นท์รถ</a>
                หรืออ่าน
                <a className="site-text-link" href="/guides/thai-used-car-crm-tent-rot">คู่มือระบบ CRM เต็นท์รถ (ภาษาไทย)</a>
              </p>
            )}
            <button
              type="button"
              className="long-guide-zh-close"
              onClick={() => setNoticeLang(null)}
              aria-label={noticeLang === 'zh' ? '关闭提示' : noticeLang === 'th' ? 'ปิดแถบแจ้งเตือน' : 'Dismiss notice'}
            >
              ×
            </button>
          </div>
        </div>
      )}
    </>
  );
}
