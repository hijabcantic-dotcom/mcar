'use client';
import {useCallback,useEffect,useRef,useState} from 'react';
import {useRouter} from 'next/navigation';
import {Check,ChevronDown,Globe} from 'lucide-react';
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
const languageOptions: readonly { value: Locale; label: string }[] = [
  { value: 'th', label: 'ไทย' },
  { value: 'en', label: 'English' },
  { value: 'zh', label: '中文' },
];

export function Language({lang,onChange}:{lang:Locale;onChange:(v:Locale)=>void}){
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const currentLabel = languageOptions.find((item) => item.value === lang)?.label ?? 'ไทย';

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(event.target as Node)) setOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      setOpen(false);
      if (wrapRef.current?.contains(document.activeElement)) triggerRef.current?.focus();
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  return (
    <div
      ref={wrapRef}
      className={open ? 'site-language-wrap is-open' : 'site-language-wrap'}
      onKeyDown={(event) => {
        if (!open || (event.key !== 'ArrowDown' && event.key !== 'ArrowUp')) return;
        const options = Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>('[role="option"]'));
        if (!options.length) return;
        event.preventDefault();
        const step = event.key === 'ArrowDown' ? 1 : -1;
        const focused = options.findIndex((option) => option === document.activeElement);
        const next = focused === -1
          ? (step === 1 ? 0 : options.length - 1)
          : (focused + step + options.length) % options.length;
        options[next].focus();
      }}
    >
      <button
        ref={triggerRef}
        type="button"
        className="site-language"
        aria-label="Language / ภาษา / 语言"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
      >
        <Globe className="site-language-globe" size={14} aria-hidden="true" />
        <span>{currentLabel}</span>
        <ChevronDown className="site-language-chevron" size={13} aria-hidden="true" />
      </button>
      {open && (
        <div className="site-language-menu" role="listbox" aria-label="Language / ภาษา / 语言">
          {languageOptions.map((option) => (
            <button
              key={option.value}
              type="button"
              role="option"
              aria-selected={option.value === lang}
              className={option.value === lang ? 'site-language-option is-selected' : 'site-language-option'}
              onClick={() => {
                setOpen(false);
                triggerRef.current?.focus();
                if (option.value !== lang) onChange(option.value);
              }}
            >
              <span>{option.label}</span>
              {option.value === lang && <Check size={14} aria-hidden="true" />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

const pricingNav = { th: 'ราคา', en: 'Pricing', zh: '定价' };

const contentNavigation = [
  { section: 'home', path: '/', label: { th: 'หน้าแรก', en: 'Home', zh: '首页' } },
  { section: 'loan', path: '/loan-calculator', label: { th: 'คำนวณค่างวดรถ', en: 'Loan Calculator', zh: '车贷计算器' } },
  { section: 'compare', path: '/compare', label: { th: 'เปรียบเทียบ', en: 'Compare', zh: '对比' } },
  { section: 'guides', path: '/guides', label: { th: 'คู่มือ', en: 'Guides', zh: '指南' } },
  { section: 'pricing', path: '/pricing', label: pricingNav },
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
  contentNav?: 'compare' | 'guides' | 'pricing';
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
          <a href={`/pricing${query}`}>{pricingNav[lang]}</a>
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
