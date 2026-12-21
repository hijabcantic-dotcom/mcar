'use client';

import { useRef, useState, type FormEvent } from 'react';
import { ArrowRight, MessageCircle, X } from 'lucide-react';
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from '../components/ui/dialog';
import { captureAttribution, readAttribution, trackEvent } from '../lib/analytics';
import { inquiryCopy } from '../lib/inquiry-copy';
import { PUBLIC_SOCIAL_DEFAULTS } from '../lib/site-config';
import type { Locale } from '../lib/types';
import { SocialLinks, useSocialUrls } from './social-links';
import './quick-inquiry.css';

const contactFields = [
  { field: 'name', max: 80, auto: 'name', required: true },
  { field: 'email', max: 254, auto: 'email', required: true },
  { field: 'dealership', max: 120, auto: 'organization', required: false },
  { field: 'phone', max: 40, auto: 'off', required: false },
] as const;

type QuickInquiryProps = { lang: Locale; lineUrl?: string; facebookUrl?: string };

export default function QuickInquiryWidget({ lang, ...urls }: QuickInquiryProps) {
  const copy = inquiryCopy[lang];
  const { lineUrl, facebookUrl } = useSocialUrls(urls);
  const [open, setOpen] = useState(false);
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent' | 'error' | 'limited'>('idle');
  const attempt = useRef<{ key: string; id: string } | null>(null);
  const query = `?lang=${lang}`;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (status === 'sending') return;
    const fields = new FormData(event.currentTarget);
    const details = {
      name: String(fields.get('name') ?? '').trim(),
      email: String(fields.get('email') ?? '').trim().toLowerCase(),
      dealership: String(fields.get('dealership') ?? '').trim(),
      phone: String(fields.get('phone') ?? '').trim(),
      message: String(fields.get('message') ?? '').trim(),
      website: String(fields.get('website') ?? ''),
      privacy: fields.has('privacy'),
    };
    if (!details.name || !details.message) {
      setStatus('error');
      return;
    }
    const key = JSON.stringify(details);
    const requestId = attempt.current?.key === key ? attempt.current.id : crypto.randomUUID();
    attempt.current = { key, id: requestId };
    setStatus('sending');
    try {
      captureAttribution();
      const utmSource = new URLSearchParams(location.search).get('utm_source')?.trim() || readAttribution().utm_source;
      const response = await fetch('/api/recruit/inquiry', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ requestId, ...details, locale: lang, pagePath: location.pathname, utmSource }),
        signal: AbortSignal.timeout(15000),
      });
      if (!response.ok) {
        setStatus(response.status === 429 ? 'limited' : 'error');
        return;
      }
      attempt.current = null;
      setStatus('sent');
      trackEvent('inquiry_submit_success', { lang });
    } catch {
      setStatus('error');
    }
  }

  return (
    <Dialog open={open} onOpenChange={(value) => {
      setOpen(value);
      if (!value && status === 'sent') setStatus('idle');
    }}>
      <DialogTrigger asChild>
        <button className="site-button inquiry-trigger" type="button">
          <MessageCircle size={19} aria-hidden="true" />{copy.open}
        </button>
      </DialogTrigger>
      <DialogContent className="mcar-site inquiry-dialog" lang={lang} showCloseButton={false}>
        <DialogClose className="inquiry-close" aria-label={copy.close}>
          <X size={20} aria-hidden="true" />
        </DialogClose>
        <DialogTitle>{copy.title}</DialogTitle>
        <DialogDescription>{copy.intro}</DialogDescription>
        {status !== 'sent' && (
          <div className="inquiry-direct">
            <span>{copy.directChat}</span>
            <div className="inquiry-social">
              <SocialLinks lang={lang} placement="inquiry_dialog"
                lineUrl={lineUrl || PUBLIC_SOCIAL_DEFAULTS.lineUrl}
                facebookUrl={facebookUrl || PUBLIC_SOCIAL_DEFAULTS.facebookUrl} />
            </div>
          </div>
        )}
        {status !== 'sent' && <form className="inquiry-form" onSubmit={submit}>
          <fieldset disabled={status === 'sending'}>
            <div className="inquiry-fields">
              {contactFields.map(({ field, max, auto, required }) => <label key={field}>{copy[field]}
                <input name={field} type={field === 'email' ? 'email' : 'text'} autoComplete={auto}
                  maxLength={max} required={required} pattern={field === 'phone' ? '[+0-9 \\(\\)@._a-zA-Z\\-]{3,40}' : undefined} />
              </label>)}
            </div>
            <label>{copy.message}<textarea name="message" rows={3} maxLength={700} required /></label>
            <label hidden>{copy.website}<input name="website" tabIndex={-1} autoComplete="off" /></label>
            <label className="inquiry-consent">
              <input name="privacy" type="checkbox" required />
              <span>{copy.consent} <a href={`/privacy${query}`} target="_blank" rel="noreferrer">{copy.privacy}</a></span>
            </label>
            <button type="submit" className="site-button">{status === 'sending' ? copy.sending : copy.send}</button>
          </fieldset>
        </form>}
        <p className="inquiry-status" role="status" data-status={status}>
          {status !== 'idle' && copy[status]}
        </p>
        <a className="site-text-link" href={`/pilot${query}#preview`}>{copy.demo}<ArrowRight size={16} aria-hidden="true" /></a>
      </DialogContent>
    </Dialog>
  );
}
