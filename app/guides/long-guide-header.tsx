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
  pairedHref: string;
  pairedLang: 'en' | 'th';
}) {
  const router = useRouter();
  const [showZhNotice, setShowZhNotice] = useState(false);

  useEffect(() => {
    document.documentElement.lang = articleLang;
  }, [articleLang]);

  const handleChange = (next: Locale) => {
    try {
      localStorage.setItem('siam-language', next);
    } catch {}
    if (next === pairedLang) {
      setShowZhNotice(false);
      router.push(pairedHref);
      return;
    }
    if (next === 'zh') {
      setShowZhNotice(true);
      return;
    }
    setShowZhNotice(false);
  };

  return (
    <>
      <SiteHeader lang={articleLang} onChange={handleChange} contentNav="guides" />
      {showZhNotice && (
        <div className="long-guide-zh-banner" role="status">
          <div className="long-guide-zh-banner-inner">
            <p>
              这篇深度对比目前提供<strong>泰语版</strong>与<strong>英文版</strong>，暂未推出中文全文。你可以直接阅读当前版本、切换
              <a className="site-text-link" href={pairedHref}>
                {pairedLang === 'th' ? '泰语全文' : '英文全文'}
              </a>
              ，或查看中文版
              <a className="site-text-link" href="/compare?lang=zh">产品对比</a>
              与
              <a className="site-text-link" href="/guides?lang=zh">指南中心</a>
              。
            </p>
            <button
              type="button"
              className="long-guide-zh-close"
              onClick={() => setShowZhNotice(false)}
              aria-label="关闭提示"
            >
              ×
            </button>
          </div>
        </div>
      )}
    </>
  );
}
