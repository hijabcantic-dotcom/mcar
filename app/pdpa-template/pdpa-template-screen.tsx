'use client';

import { useState } from 'react';
import { Printer } from 'lucide-react';
import { buildPdpaNotice, pdpaCopy, type PdpaNoticeInput } from '../../lib/pdpa-template-copy';
import type { Locale } from '../../lib/types';
import { SeoToolCopyAction, SeoToolScreen } from '../seo-tool-screen';
import { pdpaGuideStrip } from '../../lib/tool-guide-copy';
import { useSiteLanguage } from '../site-shared';
import '../pdpa-template.css';

type Channel = PdpaNoticeInput['channel'];
const channels = ['all', 'online', 'showroom'] as const;

export default function PdpaTemplateScreen({ initialLang }: { initialLang: Locale }) {
  const { lang, change } = useSiteLanguage(initialLang, { syncMetadata: true });
  const copy = pdpaCopy[lang];
  const [dealershipName, setDealershipName] = useState('');
  const [contactInfo, setContactInfo] = useState('');
  const [channel, setChannel] = useState<Channel>('all');
  const notice = buildPdpaNotice(lang, { dealershipName, contactInfo, channel });
  const [noticeTitle, ...paragraphs] = notice.split('\n\n');

  return (
    <SeoToolScreen
      id="pdpa-template"
      lang={lang}
      onLanguageChange={change}
      copy={copy}
      utmSource="seo_pdpa"
      guideStrip={pdpaGuideStrip[lang]}
    >
      <section className="calculator-inputs pdpa-fields-panel" aria-labelledby="pdpa-form-title">
        <h2 id="pdpa-form-title">{copy.formTitle}</h2>
        <div className="pdpa-fields">
          <label>
            {copy.dealerLabel}
            <input type="text" value={dealershipName} placeholder={copy.dealerPlaceholder}
              onChange={(event) => setDealershipName(event.currentTarget.value)} />
          </label>
          <label>
            {copy.contactLabel}
            <input type="text" value={contactInfo} placeholder={copy.contactPlaceholder}
              onChange={(event) => setContactInfo(event.currentTarget.value)} />
          </label>
          <label>
            {copy.channelLabel}
            <select value={channel} onChange={(event) => setChannel(event.currentTarget.value as Channel)}>
              {channels.map((key) => <option key={key} value={key}>{copy.channels[key]}</option>)}
            </select>
          </label>
        </div>
      </section>
      <section className="calculator-inputs pdpa-preview" aria-labelledby="pdpa-preview-title">
        <h2 id="pdpa-preview-title">{copy.previewTitle}</h2>
        <article className="pdpa-sheet">
          <h3>{noticeTitle}</h3>
          {paragraphs.map((paragraph, index) => (
            <p key={index} className={paragraph === copy.disclaimer ? 'pdpa-disclaimer' : undefined}>{paragraph}</p>
          ))}
        </article>
        <SeoToolCopyAction text={notice} label={copy.copyBtn} success={copy.copiedMsg}>
          <button className="site-button pdpa-print-button" type="button" onClick={() => window.print()}>
            <Printer size={17} aria-hidden="true" />{copy.printBtn}
          </button>
        </SeoToolCopyAction>
      </section>
    </SeoToolScreen>
  );
}
