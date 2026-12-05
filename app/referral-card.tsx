'use client';

import { useId, useState } from 'react';
import { buildReferralShareMessage, buildReferralUrl, referralCodeForDealership, resolveReferralCode } from '../lib/referral';
import { referralCopy } from '../lib/referral-copy';
import type { Locale } from '../lib/types';

export default function ReferralCard({ lang, initialCode = '' }: { lang: Locale; initialCode?: string }) {
  const id = useId();
  const copy = referralCopy[lang];
  const [name, setName] = useState(initialCode);
  const [feedback, setFeedback] = useState<{ text: string; status: 'copied' | 'copyFailed' }>();
  const includesLocalName = /[\p{Script=Thai}\p{Script=Han}].*[\p{Script=Thai}\p{Script=Han}]/u.test(name);
  const code = includesLocalName ? referralCodeForDealership(name) : resolveReferralCode(name);
  const url = buildReferralUrl(code, lang);
  const message = buildReferralShareMessage(lang, code);
  const currentFeedback = url && (feedback?.text === url || feedback?.text === message) ? feedback : undefined;

  async function copyText(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setFeedback({ text, status: 'copied' });
    } catch {
      setFeedback({ text, status: 'copyFailed' });
    }
  }

  return (
    <section className="referral-card" aria-labelledby={id + '-heading'}>
      <h3 id={id + '-heading'}>{copy.title}</h3>
      <p>{copy.offer}</p>
      <label htmlFor={id + '-code'}>{copy.code}</label>
      <input id={id + '-code'} value={name} placeholder="MCAR-BKK" autoComplete="off"
        aria-describedby={id + '-hint'} onChange={event => {
          setName(event.target.value);
          setFeedback(undefined);
        }} />
      <p id={id + '-hint'} className="referral-hint">{copy.hint}</p>
      {url ? <input aria-label={copy.link} value={url} readOnly dir="ltr" onFocus={event => event.target.select()} /> : null}
      <div className="referral-actions">
        <button type="button" className="site-button site-button-secondary" disabled={!url} onClick={() => void copyText(url)}>{copy.copyLink}</button>
        <button type="button" className="site-button site-button-secondary" disabled={!url} onClick={() => void copyText(message)}>{copy.copyMessage}</button>
      </div>
      <div role="status">{currentFeedback ? copy[currentFeedback.status] : ''}</div>
      {currentFeedback?.status === 'copyFailed' && currentFeedback.text === message
        ? <textarea aria-label={copy.copyMessage} readOnly value={message} onFocus={event => event.target.select()} />
        : null}
    </section>
  );
}
