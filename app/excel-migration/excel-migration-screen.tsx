'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  ArrowDown, ArrowRight, CalendarCheck, CheckCircle2, Clock3, Download, FileSpreadsheet,
  FileUp, MessageCircle, ShieldCheck, UploadCloud,
} from 'lucide-react';
import { trackEvent } from '../../lib/analytics';
import { excelMigrationCopy, migrationFileLimit, migrationTemplate } from '../../lib/excel-migration-copy';
import { PUBLIC_SOCIAL_DEFAULTS } from '../../lib/site-config';
import type { Locale } from '../../lib/types';
import QuickInquiryWidget from '../quick-inquiry-widget';
import SiteFooter from '../site-footer';
import { SiteHeader, useSiteLanguage } from '../site-shared';
import { LineIcon } from '../social-icons';
import '../public.css';
import '../editorial.css';
import './excel-migration.css';

const stepIcons = [FileUp, Clock3, CalendarCheck];
const templateUrl = '/downloads/' + migrationTemplate;
type Receipt = { reference: string; fileName: string };
type UploadError = 'invalid' | 'fileError' | 'limited' | 'failed';
type Props = { initialLang: Locale; lineUrl?: string; supportEmail?: string };

function validFile(file: File | null) {
  return !!file && file.size > 0 && file.size <= migrationFileLimit && /\.(xlsx?|csv)$/i.test(file.name);
}

function MigrationForm({ lang, lineUrl }: { lang: Locale; lineUrl?: string }) {
  const copy = excelMigrationCopy[lang];
  const [file, setFile] = useState<File | null>(null);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<UploadError | null>(null);
  const [receipt, setReceipt] = useState<Receipt | null>(null);
  const panel = useRef<HTMLElement>(null);

  useEffect(() => {
    if (receipt) {
      panel.current?.focus({ preventScroll: true });
      panel.current?.scrollIntoView({ block: 'start' });
    }
  }, [receipt]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending) return;
    if (!validFile(file)) {
      setError('fileError');
      return;
    }
    const data = new FormData(event.currentTarget);
    setError(null);
    setSending(true);
    try {
      const response = await fetch('/api/excel-migration', {
        method: 'POST', body: data, signal: AbortSignal.timeout(120000),
      });
      if (response.status === 413) return setError('fileError');
      if (response.status === 429) return setError('limited');
      const body = await response.json() as Partial<Receipt> & { received?: boolean; error?: string };
      if (!response.ok || !body.received || !body.reference || !body.fileName) {
        setError(body.error === 'MIGRATION_FILE' ? 'fileError' : body.error === 'MIGRATION_INPUT' ? 'invalid' : 'failed');
        return;
      }
      setReceipt({ reference: body.reference, fileName: body.fileName });
      setFile(null);
    } catch {
      setError('failed');
    } finally {
      setSending(false);
    }
  }

  return (
    <section id="migration-form" className="migration-panel" ref={panel} tabIndex={-1} aria-labelledby="migration-title">
      {receipt ? (
        <div className="migration-receipt" role="status">
          <CheckCircle2 size={48} aria-hidden="true" />
          <h2 id="migration-title">{copy.received}</h2>
          <dl>
            <div><dt>{copy.reference}</dt><dd>{receipt.reference}</dd></div>
            <div><dt>{copy.filename}</dt><dd>{receipt.fileName}</dd></div>
          </dl>
          <ol>{copy.next.map(step => <li key={step}>{step}</li>)}</ol>
          {lineUrl && <a className="site-button" href={lineUrl} target="_blank" rel="noopener noreferrer">
            <MessageCircle size={19} aria-hidden="true" />{copy.line}
          </a>}
        </div>
      ) : (
        <form onSubmit={submit} aria-busy={sending}>
          <h2 id="migration-title">{copy.form}</h2>
          <input type="hidden" name="locale" value={lang} />
          <input name="website" hidden tabIndex={-1} autoComplete="off" />
          <fieldset disabled={sending}>
            <div className="migration-inputs">
              <label>{copy.dealership}<input name="dealership" autoComplete="organization" required maxLength={120} /></label>
              <label>{copy.contact}<input name="contactName" autoComplete="name" required maxLength={80} /></label>
              <label>{copy.email}<input name="email" type="email" autoComplete="email" required maxLength={254} /></label>
              <label>{copy.phone}<input name="phone" autoComplete="off" minLength={3} maxLength={40} /></label>
            </div>
            <label className="migration-drop">
              <input type="file" name="file" required accept=".xlsx,.xls,.csv" aria-label={copy.pick}
                onChange={event => {
                  const selected = event.currentTarget.files?.[0] ?? null;
                  setFile(selected);
                  setError(selected && !validFile(selected) ? 'fileError' : null);
                }} />
              {file ? <FileSpreadsheet aria-hidden="true" /> : <UploadCloud aria-hidden="true" />}
              <strong>{file ? file.name : copy.pick}</strong>
              <span>{file && (file.size >= 1048576 ? (file.size / 1048576).toFixed(2) + ' MB · ' :
                Math.ceil(file.size / 1024) + ' KB · ')}{copy.formats}</span>
            </label>
            <div className="migration-consent">
              <label><input type="checkbox" name="privacy" value="true" required />{copy.consent}</label>
              <a href={lang === 'th' ? '/privacy' : '/privacy?lang=' + lang} target="_blank" rel="noopener noreferrer">{copy.privacy}</a>
            </div>
            {error && <p role="alert">{copy[error]}</p>}
            <button type="submit" className="site-button" disabled={sending}>
              {sending ? copy.sending : copy.cta}<ArrowRight size={18} aria-hidden="true" />
            </button>
            <a className="migration-line-alternative" href={lineUrl || PUBLIC_SOCIAL_DEFAULTS.lineUrl}
              target="_blank" rel="noopener noreferrer"
              onClick={() => trackEvent('social_click', { channel: 'line', placement: 'excel_migration', lang })}>
              <LineIcon size={16} /><span>{copy.lineAlternative}</span><ArrowRight size={15} aria-hidden="true" />
            </a>
          </fieldset>
        </form>
      )}
    </section>
  );
}

export default function ExcelMigrationScreen({ initialLang, lineUrl, supportEmail }: Props) {
  const { lang, change } = useSiteLanguage(initialLang, { syncMetadata: true });
  const copy = excelMigrationCopy[lang];
  return (
    <div className="mcar-site migration-page" lang={lang}>
      <SiteHeader lang={lang} onChange={change} contentNav="migration" />
      <main>
        <section className="migration-hero">
          <div className="migration-symbol" aria-hidden="true">
            <span><FileSpreadsheet size={32} /></span><ArrowRight size={22} /><span />
          </div>
          <h1>{copy.hero}</h1>
          <p>{copy.intro}</p>
          <div className="migration-actions">
            <a className="site-button" href="#migration-form">{copy.cta}<ArrowDown size={18} aria-hidden="true" /></a>
            <a className="site-text-link migration-download-link" href={templateUrl} download>
              <Download size={17} aria-hidden="true" />{copy.download}
            </a>
          </div>
        </section>
        <div className="migration-content">
          <section aria-labelledby="migration-how">
            <h2 id="migration-how">{copy.how}</h2>
            <ol className="migration-steps">
              {copy.steps.map(([heading, detail], index) => {
                const Icon = stepIcons[index];
                return (
                  <li key={heading}>
                    <div aria-hidden="true"><Icon size={25} />0{index + 1}</div>
                    <h3>{heading}</h3><p>{detail}</p>
                  </li>
                );
              })}
            </ol>
          </section>
          <section className="migration-workspace">
            <div className="migration-scope">
              <div>
                <h2>{copy.scope}</h2>
                <p>{copy.scopeNote}</p>
                <ul>{copy.fields.map(field => <li key={field}>{field}</li>)}</ul>
              </div>
              <div className="migration-template">
                <p>{copy.template}</p>
                <a href={templateUrl} download><Download size={17} aria-hidden="true" />{migrationTemplate}</a>
              </div>
              <div className="migration-promise"><ShieldCheck aria-hidden="true" /><p>{copy.promise}</p></div>
            </div>
            <MigrationForm lang={lang} lineUrl={lineUrl} />
          </section>
        </div>
      </main>
      <SiteFooter lang={lang} currentPath="/excel-migration" lineUrl={lineUrl} supportEmail={supportEmail} />
      <QuickInquiryWidget lang={lang} lineUrl={lineUrl} />
    </div>
  );
}
