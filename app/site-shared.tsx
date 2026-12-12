'use client';
import {useCallback,useEffect,useState} from 'react';
import {useRouter} from 'next/navigation';
import {ChevronDown,Globe} from 'lucide-react';
import Brand from './brand';
import type {Locale} from '../lib/types';
import {siteCopy} from '../lib/site-copy';
import {recruitmentCopy} from '../lib/recruitment-copy';

function isLocale(value: string | null): value is Locale {
  return value === 'th' || value === 'en' || value === 'zh';
}

export function useSiteLanguage(initialLang: Locale = 'th', { syncMetadata = false } = {}) {
  const [lang, setLang] = useState(initialLang);
  const router = useRouter();
  const updateUrl = useCallback((value: Locale) => {
    const url = new URL(location.href);
    url.searchParams.set('lang', value);
    const href = url.pathname + url.search + url.hash;
    if (syncMetadata) router.replace(href, { scroll: false });
    else history.replaceState(null, '', href);
  }, [router, syncMetadata]);

  useEffect(() => {
    const query = new URLSearchParams(location.search);
    if (syncMetadata && query.has('lang')) {
      setLang(initialLang);
      return;
    }

    const requested = query.get('lang');
    let stored: string | null = null;
    try { stored = localStorage.getItem('siam-language'); } catch {}
    const value = isLocale(requested) ? requested : isLocale(stored) ? stored : initialLang;
    setLang(value);
    if (syncMetadata && value !== initialLang) updateUrl(value);
  }, [initialLang, syncMetadata, updateUrl]);

  useEffect(() => {
    document.documentElement.lang = lang === 'zh' ? 'zh-CN' : lang;
  }, [lang]);

  const change = (value: Locale) => {
    setLang(value);
    try { localStorage.setItem('siam-language', value); } catch {}
    updateUrl(value);
  };

  return { lang, change, c: siteCopy[lang] };
}
export function Language({lang,onChange}:{lang:Locale;onChange:(v:Locale)=>void}){
  return (
    <span className="site-language-wrap">
      <Globe className="site-language-globe" size={14} aria-hidden="true" />
      <select className="site-language" aria-label="Language / ภาษา / 语言" value={lang} onChange={e=>onChange(e.target.value as Locale)}>
        <option value="th">ไทย</option>
        <option value="en">English</option>
        <option value="zh">中文</option>
      </select>
      <ChevronDown className="site-language-chevron" size={13} aria-hidden="true" />
    </span>
  );
}

const contentNavigation = [
  { section: 'home', path: '/', label: { th: 'หน้าแรก', en: 'Home', zh: '首页' } },
  { section: 'loan', path: '/loan-calculator', label: { th: 'คำนวณค่างวดรถ', en: 'Loan Calculator', zh: '车贷计算器' } },
  { section: 'compare', path: '/compare', label: { th: 'เปรียบเทียบ', en: 'Compare', zh: '对比' } },
  { section: 'guides', path: '/guides', label: { th: 'คู่มือ', en: 'Guides', zh: '指南' } },
] as const;

const contentPilot = {
  th: 'ทดลองฟรี 30 วัน',
  en: 'Start 30-day free pilot',
  zh: '申请 30 天免费试用',
};

export function SiteHeader({ lang, onChange, compact = false, contentNav }: {
  lang: Locale;
  onChange: (value: Locale) => void;
  compact?: boolean;
  contentNav?: 'compare' | 'guides';
}) {
  const c = siteCopy[lang];
  const query = `?lang=${lang}`;
  return (
    <header className={contentNav ? 'site-nav site-nav-content' : 'site-nav'}>
      <div className="site-nav-inner">
        <a href={`/${query}`} aria-label="MCar Lead"><Brand /></a>
        {contentNav ? (
          <nav className="site-nav-links" aria-label={c.navProduct}>
            {contentNavigation.map(({ section, path, label }) => (
              <a key={section} href={path + query} aria-current={contentNav === section ? 'true' : undefined}>
                {label[lang]}
              </a>
            ))}
          </nav>
        ) : !compact && <nav className="site-nav-links" aria-label={c.navProduct}>
          <a href="#product">{c.navProduct}</a>
          <a href="#workflow">{c.navFlow}</a>
          <a href="#team">{c.navAccess}</a>
          <a href={`/pilot${query}`}>{recruitmentCopy[lang].nav}</a>
        </nav>}
        <div className="site-nav-actions">
          <Language lang={lang} onChange={onChange} />
          {contentNav
            ? <a className="site-nav-login" href={`/pilot${query}`}>{contentPilot[lang]}</a>
            : !compact && <a className="site-nav-login" href={`/login${query}`}>{c.login}</a>}
        </div>
      </div>
    </header>
  );
}
export {authRequest} from '../lib/account-client';
