'use client';

import type { ReactNode } from 'react';
import { PUBLIC_SOCIAL_DEFAULTS } from '../lib/site-config';
import { siteCopy } from '../lib/site-copy';
import type { Locale } from '../lib/types';
import Brand from './brand';
import { SocialLinks, useSocialUrls } from './social-links';

const columns = [
  {
    heading: { zh: '产品', en: 'Product', th: 'ผลิตภัณฑ์' },
    links: [
      { path: '/', zh: '首页', en: 'Home', th: 'หน้าแรก' },
      { path: '/pricing', zh: '方案与定价', en: 'Pricing', th: 'ราคาและแพ็กเกจ' },
      { path: '/demo', zh: '互动演示', en: 'Interactive Demo', th: 'เดโมแบบโต้ตอบ' },
      { path: '/pilot', zh: '30 天免费试用', en: '30-Day Free Pilot', th: 'ทดลองฟรี 30 วัน' },
      { path: '/excel-migration', zh: 'Excel 免费迁移', en: 'Free Excel Migration', th: 'ย้ายข้อมูลจาก Excel ฟรี' },
      { path: '/guide', zh: '使用指引', en: 'Getting Started Guide', th: 'คู่มือเริ่มต้นใช้งาน' },
      { path: '/login', zh: '登录', en: 'Sign in', th: 'เข้าสู่ระบบ' },
    ],
  },
  {
    heading: { zh: '免费工具', en: 'Free Tools', th: 'เครื่องมือฟรี' },
    links: [
      { path: '/loan-calculator', zh: '车贷月供计算器', en: 'Car Loan Calculator', th: 'คำนวณค่างวดรถ' },
      { path: '/calculator', zh: '漏单收益计算器', en: 'Lead Loss Calculator', th: 'คำนวณยอดขายที่หายไป' },
      { path: '/pdpa-template', zh: 'PDPA 隐私模板', en: 'PDPA Notice Template', th: 'เทมเพลต PDPA' },
      { path: '/margin-calculator', zh: '单车毛利计算器', en: 'Dealership Margin', th: 'คำนวณกำไรต่อคัน' },
      { path: '/transfer-fee-calculator', zh: '过户费计算器', en: 'DLT Transfer Fee', th: 'คำนวณค่าโอนรถ' },
      { path: '/script-templates', zh: 'LINE 销售话术', en: 'LINE Sales Scripts', th: 'สคริปต์ขายทาง LINE' },
    ],
  },
  {
    heading: { zh: '指南与对比', en: 'Resources', th: 'คู่มือและเปรียบเทียบ' },
    links: [
      { path: '/compare', zh: 'CRM 方案对比', en: 'CRM Comparisons', th: 'เปรียบเทียบ CRM' },
      { path: '/guides', zh: '泰国车行实战指南', en: 'Dealership Guides', th: 'คู่มือโชว์รูมรถ' },
      {
        path: '/guides/thai-used-car-crm-tent-rot',
        paths: { th: '/guides/thai-used-car-crm-tent-rot', en: '/guides/used-car-dealer-crm', zh: '/guides/used-car-dealer-crm-zh' },
        th: 'คู่มือระบบ CRM เต็นท์รถ (2569)',
        en: 'Used Car Dealer CRM Guide (2026)',
        zh: '泰国车行 CRM 选型与费用（2026）',
      },
      {
        path: '/guides/line-crm-used-car-showroom-thailand',
        paths: { th: '/guides/line-crm-used-car-showroom-thailand', en: '/guides/line-crm-used-car-showroom-thailand-en', zh: '/guides/line-crm-used-car-showroom-thailand-zh' },
        th: 'คู่มือ LINE CRM เต็นท์รถ',
        en: 'LINE CRM for Used-Car Showrooms',
        zh: 'LINE CRM 防飞单与线索分配',
      },
      {
        path: '/guides/crm-software-used-car-dealer-thailand',
        paths: { th: '/guides/crm-software-used-car-dealer-thailand', en: '/guides/crm-software-used-car-dealer-thailand-en', zh: '/guides/crm-software-used-car-dealer-thailand-zh' },
        th: 'เทียบโปรแกรม CRM เต็นท์รถไทย',
        en: 'Thai Used-Car CRM Comparison',
        zh: '泰国二手车行 CRM 软件横评',
      },
    ],
  },
] as const;

const terms = { zh: '服务条款', en: 'Terms', th: 'ข้อกำหนดการให้บริการ' };
const refund = { zh: '退款政策', en: 'Refund Policy', th: 'นโยบายการคืนเงิน' };

type SiteFooterProps = {
  lang: Locale;
  currentPath: string;
  className?: string;
  supportEmail?: string;
  lineUrl?: string;
  facebookUrl?: string;
  onLineClick?: () => void;
  pilotUrl?: string;
  printAction?: ReactNode;
};

export default function SiteFooter({
  lang, currentPath, className, supportEmail, onLineClick, pilotUrl, printAction, ...urls
}: SiteFooterProps) {
  const query = lang === 'th' ? '' : `?lang=${lang}`;
  const copy = siteCopy[lang];
  const { lineUrl, facebookUrl } = useSocialUrls(urls);
  const resolvedEmail = supportEmail || PUBLIC_SOCIAL_DEFAULTS.supportEmail;
  const resolvedLineUrl = lineUrl || PUBLIC_SOCIAL_DEFAULTS.lineUrl;
  const resolvedFacebookUrl = facebookUrl || PUBLIC_SOCIAL_DEFAULTS.facebookUrl;

  return (
    <footer className={className ? `site-footer ${className}` : 'site-footer'}>
      <div className="site-footer-inner">
        <div className="site-footer-grid">
          <div className="site-footer-brand">
            <Brand />
            <p>{copy.footer}</p>
            <div className="site-footer-contact">
              <span>{copy.operator}</span>
              <a href={`mailto:${resolvedEmail}`}>{resolvedEmail}</a>
            </div>
            <div className="site-footer-social">
              <SocialLinks lang={lang} placement="footer" onLineClick={onLineClick}
                lineUrl={resolvedLineUrl} facebookUrl={resolvedFacebookUrl} />
            </div>
          </div>
          {columns.map(({ heading, links }) => (
            <nav className="site-footer-column" key={heading.en} aria-label={heading[lang]}>
              <h2>{heading[lang]}</h2>
              <ul>
                {links.map((item) => {
                  const targetPath = 'paths' in item ? item.paths[lang] : item.path;
                  const href = item.path === '/pilot' && pilotUrl
                    ? pilotUrl
                    : targetPath.startsWith('/guides/')
                      ? targetPath
                      : targetPath + query;
                  return (
                    <li key={item.path}>
                      <a href={href} aria-current={currentPath === targetPath ? 'page' : undefined}>{item[lang]}</a>
                    </li>
                  );
                })}
                {heading.en === 'Resources' && printAction && <li>{printAction}</li>}
              </ul>
            </nav>
          ))}
        </div>
        <div className="site-footer-legal">
          <span>© {new Date().getUTCFullYear()} MCar Lead</span>
          <div>
            <a href={`/privacy${query}`} aria-current={currentPath === '/privacy' ? 'page' : undefined}>{copy.privacy}</a>
            <a href={`/terms${query}`} aria-current={currentPath === '/terms' ? 'page' : undefined}>{terms[lang]}</a>
            <a href={`/refund${query}`} aria-current={currentPath === '/refund' ? 'page' : undefined}>{refund[lang]}</a>
          </div>
        </div>
      </div>
    </footer>
  );
}
