'use client';

import ReferralCard from '../referral-card';
import {referralCodeForDealership} from '../../lib/referral';
import {referralCopy} from '../../lib/referral-copy';
import SeoToolLinks from '../seo-tool-links';
import {
  useEffect, useRef, useState,
  type FocusEvent, type FormEvent, type KeyboardEvent, type MouseEvent,
} from 'react';
import {
  ArrowRight, CalendarDays, Check, CheckCircle2, Copy, LayoutDashboard, LockKeyhole,
  MessageSquare, Smartphone, UsersRound,
} from 'lucide-react';
import Brand from '../brand';
import {Tabs, TabsContent, TabsList, TabsTrigger} from '../../components/ui/tabs';
import {ProductPhone, ProductScreen} from '../product-preview';
import {Language, useSiteLanguage} from '../site-shared';
import {captureAttribution, readAttribution, trackEvent} from '../../lib/analytics';
import {applicationError, recruitmentCopy, type RecruitmentCopy} from '../../lib/recruitment-copy';
import {ApiError, request} from '../../lib/mutation-client';
import {tabStorage, readFormDraft, writeFormDraft, clearFormDraft} from '../../lib/form-draft';
import type {SiteCopy} from '../../lib/site-copy';
import type {Locale} from '../../lib/types';
import '../public.css';

type Tool = keyof RecruitmentCopy['toolChoices'];
const tools: Tool[] = ['chat', 'sheets', 'ads', 'manual', 'other'];
const teamSizes = {'1': '1', '2-3': '2–3', '4-10': '4–10', '11+': '11+'};
const empty = {
  dealership: '', city: '', contactName: '', phone: '', email: '',
  kind: '', teamSize: '', enquiries: 'unknown', tools: '', goal: '', feedback: false, privacy: false,
};
type Submission = typeof empty & {
  requestId: string; locale: Locale; website: string;
  utmSource?: string; utmMedium?: string; utmCampaign?: string;
};
type Fields = typeof empty & {selectedTools: Tool[]};
type Draft = {fields: Partial<Fields>; submission?: Submission};
type Field = keyof typeof empty;
type TextField = 'dealership' | 'city' | 'contactName' | 'phone' | 'email';
type ChoiceField = 'kind' | 'teamSize' | 'enquiries';
const fieldOrder: Field[] = [
  'dealership', 'city', 'contactName', 'phone', 'email', 'kind', 'teamSize',
  'enquiries', 'tools', 'goal', 'feedback', 'privacy',
];
const inputLimits = {dealership: 120, city: 80, contactName: 80, phone: 40, email: 254};
const draftKey = 'mcar-dealer-pilot-v1';
const endpoint = '/api/recruit/applications';
const fieldId = (field: Field) => 'pilot-' + field;

function composeTools(fields: Fields, c: RecruitmentCopy) {
  const selected = tools.filter(tool => fields.selectedTools.includes(tool));
  return [...selected.map(tool => c.toolChoices[tool]), fields.tools.trim()].filter(Boolean).join(', ');
}

function isValid(field: Field, fields: Fields, c: RecruitmentCopy) {
  switch (field) {
    case 'dealership':
    case 'city':
    case 'contactName':
      return !!fields[field].trim() && fields[field].length <= inputLimits[field];
    case 'phone':
      return fields.phone.length <= inputLimits.phone &&
        !/[^+\d ()@._a-zA-Z-]/.test(fields.phone) &&
        (!fields.phone.trim() || fields.phone.trim().length >= 3);
    case 'email':
      return fields.email.length <= inputLimits.email && /^[^\s<>@]+@[^\s<>@]+\.[^\s<>@]+$/.test(fields.email.trim());
    case 'kind':
      return Object.hasOwn(c.kinds, fields.kind);
    case 'teamSize':
      return Object.hasOwn(teamSizes, fields.teamSize);
    case 'enquiries':
      return Object.hasOwn(c.volumes, fields.enquiries);
    case 'tools':
      return composeTools(fields, c).length <= 300;
    case 'goal':
      return fields.goal.length <= 700;
    default:
      return fields[field];
  }
}

function PilotPreview({c, site, lang}: {c: RecruitmentCopy; site: SiteCopy; lang: Locale}) {
  const [step, setStep] = useState(0);
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);

  function navigate(event: KeyboardEvent<HTMLButtonElement>) {
    const count = c.previewTabs.length;
    let next = step;
    switch (event.key) {
      case 'ArrowLeft': next = (step + count - 1) % count; break;
      case 'ArrowRight': next = (step + 1) % count; break;
      case 'Home': next = 0; break;
      case 'End': next = count - 1; break;
      default: return;
    }
    event.preventDefault();
    setStep(next);
    tabRefs.current[next]?.focus();
  }

  return (
    <section className="recruit-band recruit-band-alt" id="preview" aria-labelledby="pilot-preview-title">
      <div className="recruit-shell recruit-preview">
        <div className="recruit-section-heading">
          <p className="site-eyebrow">{c.previewEyebrow}</p>
          <h2 id="pilot-preview-title">{c.previewTitle}</h2>
          <p>{c.previewIntro}</p>
        </div>
        <Tabs defaultValue="screens" activationMode="manual" className="recruit-preview-modes">
          <TabsList className="recruit-preview-mode-list" aria-labelledby="pilot-preview-title">
            <TabsTrigger value="screens">{c.previewScreens}</TabsTrigger>
            <TabsTrigger value="video">{c.previewVideo}</TabsTrigger>
          </TabsList>
          <TabsContent value="screens">
            <div className="recruit-preview-tabs" role="tablist" aria-label={c.previewScreens}>
              {c.previewTabs.map((label, i) => (
                <button
                  key={i} type="button" role="tab" id={'pilot-preview-tab-' + i}
                  aria-controls={'pilot-preview-panel-' + i} aria-selected={i === step}
                  ref={el => {tabRefs.current[i] = el;}} tabIndex={i === step ? 0 : -1}
                  onClick={() => setStep(i)} onKeyDown={navigate}
                >{label}</button>
              ))}
            </div>
            <figure className="recruit-preview-figure">
              {c.previewTabs.map((_, i) => (
                <div
                  key={i} id={'pilot-preview-panel-' + i} role="tabpanel" tabIndex={0}
                  aria-labelledby={'pilot-preview-tab-' + i} hidden={i !== step}
                >
                  {i === step && (
                    <div className={'recruit-preview-stage recruit-preview-stage-' + i}>
                      {i !== 1 && (
                        <div className="recruit-preview-manager">
                          <p className="recruit-preview-role"><LayoutDashboard size={16} aria-hidden="true"/>{site.manager}</p>
                          <ProductScreen c={site} step={i}/>
                        </div>
                      )}
                      {i !== 2 && (
                        <div className="recruit-preview-phone">
                          <p className="recruit-preview-role"><Smartphone size={16} aria-hidden="true"/>{site.sales}</p>
                          <ProductPhone c={site}/>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              ))}
              <figcaption>{c.previewCaption}</figcaption>
            </figure>
          </TabsContent>
          <TabsContent value="video">
            <figure className="recruit-preview-figure">
              <video className="recruit-preview-video" controls playsInline preload="metadata"
                poster="/demo/mcar-walkthrough-poster.png?v=6" aria-label={c.previewVideo}
                onPlay={() => trackEvent('pilot_video_play', {lang})}>
                <source src="/demo/mcar-walkthrough-th.mp4?v=6" type="video/mp4"/>
              </video>
              <figcaption>{c.previewVideoCaption}</figcaption>
            </figure>
          </TabsContent>
        </Tabs>
      </div>
    </section>
  );
}

export default function PilotRecruitment({initialLang, lineUrl, supportEmail, invitedDealer = '', referralCode = ''}: {
  initialLang: Locale;
  lineUrl: string;
  supportEmail: string;
  invitedDealer?: string;
  referralCode?: string;
}) {
  const {lang, change, c: site} = useSiteLanguage(initialLang, {syncMetadata: true});
  const c = recruitmentCopy[lang];
  const [fields, setFields] = useState<Fields>({...empty, dealership: invitedDealer, selectedTools: []});
  const [pending, setPending] = useState<Submission | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [receipt, setReceipt] = useState<{id: string; dealership: string} | null>(null);
  const received = receipt?.id ?? '';
  const [checked, setChecked] = useState<Partial<Record<Field, boolean>>>({});
  const [outsideApplication, setOutsideApplication] = useState(false);
  const [copyState, setCopyState] = useState<'copied' | 'copyFailed' | ''>('');
  const applicationRef = useRef<HTMLElement>(null);
  const successRef = useRef<HTMLDivElement>(null);
  const copyTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lock = useRef(false);
  const viewed = useRef(false);
  const interacted = useRef(false);

  useEffect(() => {
    const saved = readFormDraft<Draft>(tabStorage(), draftKey);
    if (saved?.value.fields) {
      const {fields: draft} = saved.value;
      setFields({
        ...empty, ...draft, dealership: draft.dealership || invitedDealer,
        selectedTools: draft.selectedTools ?? [], enquiries: draft.enquiries || 'unknown',
      });
    }
    if (saved?.pending && saved.value.submission) {
      setPending(saved.value.submission);
      setError('NETWORK');
    }
  }, [invitedDealer]);

  useEffect(() => {
    if (viewed.current) return;
    viewed.current = true;
    captureAttribution();
    trackEvent('pilot_view', {lang});
  }, [lang]);

  useEffect(() => {
    const application = applicationRef.current;
    if (!application || received || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(([entry]) => setOutsideApplication(!entry.isIntersecting));
    observer.observe(application);
    return () => observer.disconnect();
  }, [received]);

  useEffect(() => {
    if (received) successRef.current?.focus();
  }, [received]);

  useEffect(() => () => {
    if (copyTimer.current) clearTimeout(copyTimer.current);
  }, []);

  function jumpToApplication(event: MouseEvent<HTMLAnchorElement>, source?: 'hero' | 'header' | 'sticky') {
    if (event.button !== 0 || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    event.preventDefault();
    if (source) trackEvent('pilot_cta_click', {lang, source});
    if (location.hash !== '#application') history.pushState(null, '', '#application');
    const target = document.getElementById(fieldId('dealership')) as HTMLInputElement | null;
    if (target && !target.matches(':disabled')) target.focus({preventScroll: true});
    else if (received) successRef.current?.focus({preventScroll: true});
    else document.getElementById('pilot-submit')?.focus({preventScroll: true});
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    applicationRef.current?.scrollIntoView({behavior: reducedMotion ? 'instant' : 'smooth'});
  }

  function interact() {
    if (interacted.current) return;
    interacted.current = true;
    trackEvent('pilot_form_start', {lang});
  }

  function edit(next: Partial<Fields>) {
    const value = {...fields, ...next};
    setFields(value);
    writeFormDraft(tabStorage(), draftKey, {fields: value});
  }

  function check(field: Field, event?: FocusEvent<HTMLElement>) {
    if (event?.currentTarget.contains(event.relatedTarget)) return;
    setChecked(previous => ({...previous, [field]: true}));
  }

  const invalid = (field: Field) => !!checked[field] && !isValid(field, fields, c);
  const described = (field: Field) => ({
    'aria-invalid': invalid(field) || undefined,
    'aria-describedby': invalid(field) ? fieldId(field) + '-error' : undefined,
  });
  const fieldError = (field: Field) => invalid(field) && (
    <p className="recruit-field-error" id={fieldId(field) + '-error'}>{c.validation[field]}</p>
  );

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (lock.current) return;
    interact();
    let submission = pending;
    if (!submission) {
      const invalidFields = fieldOrder.filter(field => !isValid(field, fields, c));
      if (invalidFields.length) {
        setChecked(Object.fromEntries(fieldOrder.map(field => [field, true])));
        setError('');
        trackEvent('pilot_submit_error', {lang, code: 'VALIDATION'});
        requestAnimationFrame(() => {
          const first = document.getElementById(fieldId(invalidFields[0]));
          first?.focus({preventScroll: true});
          first?.scrollIntoView({block: 'center'});
        });
        return;
      }
      const {selectedTools: _selectedTools, ...values} = fields;
      const utm = readAttribution();
      submission = {
        ...values, tools: composeTools(fields, c), requestId: crypto.randomUUID(), locale: lang,
        website: String(new FormData(event.currentTarget).get('website') || ''),
        utmSource: utm.utm_source || '', utmMedium: utm.utm_medium || '', utmCampaign: utm.utm_campaign || '',
      };
    }
    if (!writeFormDraft(tabStorage(), draftKey, {fields, submission}, true)) {
      setError('LOCAL_STORAGE');
      trackEvent('pilot_submit_error', {lang, code: 'LOCAL_STORAGE'});
      return;
    }
    lock.current = true;
    setBusy(true);
    setPending(submission);
    setError('');
    try {
      const result = await request<{id: string; received: boolean}>(endpoint, {
        method: 'POST', body: JSON.stringify(submission),
      });
      if (result.id !== submission.requestId || result.received !== true) throw new ApiError('NETWORK', true);
      clearFormDraft(tabStorage(), draftKey);
      setPending(null);
      setReceipt({id: result.id, dealership: submission.dealership});
      trackEvent('pilot_submit_success', {lang});
    } catch (e) {
      const problem = e instanceof ApiError ? e : new ApiError('NETWORK', true);
      const code = problem.uncertain ? 'NETWORK' : problem.code;
      setError(code);
      trackEvent('pilot_submit_error', {lang, code});
      if (!problem.uncertain) {
        setPending(null);
        writeFormDraft(tabStorage(), draftKey, {fields});
      }
    } finally {
      setBusy(false);
      lock.current = false;
    }
  }

  const reference = received.slice(0, 8).toUpperCase();

  async function copyReference() {
    try {
      await navigator.clipboard.writeText(reference);
      if (copyTimer.current) clearTimeout(copyTimer.current);
      setCopyState('copied');
      copyTimer.current = setTimeout(() => setCopyState(''), 2000);
    } catch {
      setCopyState('copyFailed');
    }
  }

  const textField = (field: TextField, autoComplete: string, type = 'text') => (
    <div className={'recruit-field' + (field === 'email' ? ' recruit-wide' : '')}>
      <label htmlFor={fieldId(field)}>{c[field]}</label>
      <input
        id={fieldId(field)} name={field} autoComplete={autoComplete} type={type}
        value={fields[field]} placeholder={c.placeholders[field]} maxLength={inputLimits[field]}
        required={field !== 'phone'} inputMode={field === 'phone' ? 'text' : undefined}
        onChange={event => edit({[field]: event.target.value})} onBlur={() => check(field)}
        {...described(field)}
      />
      {fieldError(field)}
    </div>
  );

  const choices = (field: ChoiceField, label: string, options: Record<string, string>, segmented = false) => (
    <fieldset className="recruit-choice recruit-wide" onBlur={event => check(field, event)} {...described(field)}>
      <legend>{label}</legend>
      <div className={segmented ? 'recruit-chips recruit-segments' : 'recruit-chips'}>
        {Object.entries(options).map(([value, title], i) => (
          <label className="recruit-chip-option" key={value}>
            <input
              type="radio" id={i === 0 ? fieldId(field) : undefined} name={field} value={value}
              checked={fields[field] === value} required={field !== 'enquiries'}
              onChange={() => edit({[field]: value})} {...described(field)}
            />
            <span className="recruit-chip">{title}</span>
          </label>
        ))}
      </div>
      {fieldError(field)}
    </fieldset>
  );

  const summaries = [
    {Icon: UsersRound, title: c.who, body: c.whoBody},
    {Icon: MessageSquare, title: c.feedbackTitle, body: c.feedbackBody},
    {Icon: CalendarDays, title: c.nextTitle, body: c.nextBody},
  ];

  return (
    <div className="mcar-site recruit-page" lang={lang === 'zh' ? 'zh-CN' : lang}>
      <a className="site-skip" href="#application" onClick={jumpToApplication}>{c.apply}</a>
      <header className="site-nav recruit-nav">
        <div className="site-nav-inner">
          <a href={'/?lang=' + lang} aria-label="MCar Lead"><Brand/></a>
          <div className="site-nav-actions">
            <Language lang={lang} onChange={change}/>
            <a className="recruit-home-link" href={'/?lang=' + lang}>{c.home}</a>
            {!received && (
              <a className="site-button recruit-nav-cta" href="#application" onClick={event => jumpToApplication(event, 'header')}>
                {c.mobileApply}
              </a>
            )}
          </div>
        </div>
      </header>
      <main>
        <section className="recruit-band">
          <div className="recruit-shell recruit-hero">
            <div>
              {invitedDealer ? (
                <p className="recruit-personal-badge"><span>{c.personalBadge.replace('{dealer}', () => invitedDealer)}</span></p>
              ) : (
                <p className="site-eyebrow">{c.program}</p>
              )}
              <h1>{c.title}</h1>
              <p className="recruit-intro">{c.intro}</p>
              {invitedDealer && <p className="recruit-personal-note">{c.personalNote.replace('{dealer}', () => invitedDealer)}</p>}
              {!received && (
                <div className="recruit-hero-actions">
                  <a className="site-button" href="#application" onClick={event => jumpToApplication(event, 'hero')}>
                    {c.apply}<ArrowRight size={18} aria-hidden="true"/>
                  </a>
                  {lineUrl && (
                    <a className="recruit-line-link" href={lineUrl} target="_blank" rel="noopener noreferrer"
                      onClick={() => trackEvent('pilot_line_click', {lang, source: 'hero'})}>{c.lineHero}</a>
                  )}
                </div>
              )}
              <ul className="recruit-trust">
                {c.trust.map(text => <li key={text}><Check size={15} aria-hidden="true"/>{text}</li>)}
              </ul>
            </div>
            <div className="recruit-offer">
              <div className="recruit-days"><strong>30</strong><span>{c.days}</span></div>
              <p>{c.trialStarts}</p>
              <ul>
                {c.offer.map(text => <li key={text}><Check size={17} aria-hidden="true"/>{text}</li>)}
              </ul>
            </div>
          </div>
        </section>
        <PilotPreview c={c} site={site} lang={lang}/>
        <section className="recruit-band" aria-labelledby="pilot-timeline-title">
          <div className="recruit-shell">
            <div className="recruit-section-heading"><h2 id="pilot-timeline-title">{c.timelineTitle}</h2></div>
            <ol className="recruit-timeline">
              {c.timeline.map(({title, body}, i) => (
                <li key={i}>
                  <span className="recruit-step" aria-hidden="true">0{i + 1}</span>
                  <h3>{title}</h3>
                  <p>{body}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>
        <div className="recruit-band recruit-band-alt">
          <div className="recruit-shell recruit-content">
            <aside className="recruit-summary" aria-label={c.program}>
              {summaries.map(({Icon, title, body}) => (
                <section key={title}>
                  <Icon size={21} aria-hidden="true"/><h3>{title}</h3><p>{body}</p>
                </section>
              ))}
            </aside>
            <section className="recruit-form-card" id="application" ref={applicationRef} aria-labelledby="application-title">
              {receipt ? (
                <div className="recruit-success" ref={successRef} tabIndex={-1}>
                  <CheckCircle2 size={42} aria-hidden="true"/>
                  <h2 id="application-title">{c.success}</h2>
                  <p>{c.successBody}</p>
                  <div className="recruit-reference">
                    <div><span>{c.reference}</span><code>{reference}</code></div>
                    <button className="recruit-chip" type="button" onClick={() => void copyReference()}>
                      {copyState === 'copied' ? <Check size={16} aria-hidden="true"/> : <Copy size={16} aria-hidden="true"/>}
                      {copyState === 'copied' ? c.copied : c.copyReference}
                    </button>
                  </div>
                  <span className={copyState === 'copyFailed' ? 'recruit-field-error' : 'recruit-visually-hidden'} role="status">
                    {copyState && c[copyState]}
                  </span>
                  <ol className="recruit-success-next">
                    {c.successNext.map(text => <li key={text}><Check size={17} aria-hidden="true"/>{text}</li>)}
                  </ol>
                  <div className="recruit-success-actions">
                    <a className="site-button" href={'/guide?lang=' + lang}>{c.guide}<ArrowRight size={16} aria-hidden="true"/></a>
                    {lineUrl && (
                      <a className="recruit-line-link" href={lineUrl} target="_blank" rel="noopener noreferrer"
                        onClick={() => trackEvent('pilot_line_click', {lang, source: 'success'})}>{c.lineSuccess}</a>
                    )}
                    <a className="site-text-link" href={'/?lang=' + lang}>{c.home}</a>
                  </div>
                  <ReferralCard lang={lang} initialCode={referralCodeForDealership(receipt.dealership)} />
                </div>
              ) : (
                <>
                  <h2 id="application-title">{c.formTitle}</h2>
                  <p className="recruit-form-intro">{c.formIntro}</p>
                  {referralCode ? (
                    <aside className="referral-banner">
                      <strong>{referralCopy[lang].banner} · <bdi>{referralCode}</bdi></strong>
                      <p>{referralCopy[lang].offer}</p>
                    </aside>
                  ) : null}
                  <form
                    onSubmit={submit} noValidate aria-busy={busy}
                    onPointerDownCapture={interact} onKeyDownCapture={interact} onChangeCapture={interact}
                  >
                    <fieldset className="recruit-form-fields" disabled={busy || !!pending}>
                      <fieldset className="recruit-form-group">
                        <legend>{c.groupStore}</legend>
                        <div className="recruit-fields">
                          {textField('dealership', 'organization')}{textField('city', 'address-level1')}
                          <div className="recruit-chips recruit-city-chips recruit-wide" role="group" aria-label={c.city}>
                            {c.cities.map(city => (
                              <button
                                key={city} type="button" className="recruit-chip" aria-pressed={fields.city === city}
                                onClick={() => edit({city})}
                              >{city}</button>
                            ))}
                            <button
                              type="button" className="recruit-chip"
                              aria-pressed={!!fields.city.trim() && !c.cities.includes(fields.city)}
                              onClick={() => {
                                if (c.cities.includes(fields.city)) edit({city: ''});
                                document.getElementById(fieldId('city'))?.focus();
                              }}
                            >{c.otherCity}</button>
                          </div>
                          {textField('contactName', 'name')}{textField('phone', 'tel', 'text')}{textField('email', 'email', 'email')}
                        </div>
                      </fieldset>
                      <fieldset className="recruit-form-group">
                        <legend>{c.groupTeam}</legend>
                        <div className="recruit-fields">
                          {choices('kind', c.kind, c.kinds, true)}
                          {choices('teamSize', c.teamSize, teamSizes, true)}
                          {choices('enquiries', c.enquiriesOptional, c.volumes)}
                          <fieldset className="recruit-choice recruit-wide" onBlur={event => check('tools', event)} {...described('tools')}>
                            <legend>{c.toolsOptional}</legend>
                            <div className="recruit-chips">
                              {tools.map(tool => (
                                <label className="recruit-chip-option" key={tool}>
                                  <input
                                    type="checkbox" checked={fields.selectedTools.includes(tool)}
                                    onChange={event => edit({selectedTools: event.target.checked
                                      ? [...fields.selectedTools, tool]
                                      : fields.selectedTools.filter(value => value !== tool)})}
                                  />
                                  <span className="recruit-chip">{c.toolChoices[tool]}</span>
                                </label>
                              ))}
                            </div>
                            <div className="recruit-field recruit-tools-note">
                              <label htmlFor={fieldId('tools')}>{c.toolsNote}</label>
                              <input
                                id={fieldId('tools')} name="tools" value={fields.tools} maxLength={300}
                                placeholder={c.placeholders.tools} onChange={event => edit({tools: event.target.value})}
                                {...described('tools')}
                              />
                            </div>
                            {fieldError('tools')}
                          </fieldset>
                          <div className="recruit-field recruit-wide">
                            <label htmlFor={fieldId('goal')}>{c.goal}</label>
                            <textarea
                              id={fieldId('goal')} name="goal" rows={2} maxLength={700}
                              value={fields.goal} placeholder={c.placeholders.goal}
                              onChange={event => edit({goal: event.target.value})} onBlur={() => check('goal')}
                              {...described('goal')}
                            />
                            {fieldError('goal')}
                          </div>
                          <div className="recruit-trap" aria-hidden="true"><input name="website" tabIndex={-1} autoComplete="off"/></div>
                        </div>
                      </fieldset>
                      <div className="recruit-consents">
                        {(['feedback', 'privacy'] as const).map(field => (
                          <div key={field}>
                            <label className="recruit-check">
                              <input
                                id={fieldId(field)} name={field} type="checkbox" checked={fields[field]} required
                                onChange={event => edit({[field]: event.target.checked})} onBlur={() => check(field)}
                                {...described(field)}
                              />
                              <span>{c[field]}</span>
                            </label>
                            {fieldError(field)}
                          </div>
                        ))}
                      </div>
                    </fieldset>
                    <a className="recruit-privacy" href={'/privacy?lang=' + lang} target="_blank" rel="noopener">{c.privacyLink}</a>
                    {error && <p className="recruit-error" role="alert">{applicationError(lang, error)}</p>}
                    <p className="recruit-submit-note"><LockKeyhole size={15} aria-hidden="true"/>{c.submitNote}</p>
                    <button className="site-button recruit-submit" id="pilot-submit" type="submit" disabled={busy}>
                      {busy ? c.sending : pending ? c.retry : c.send}<ArrowRight size={18} aria-hidden="true"/>
                    </button>
                  </form>
                </>
              )}
            </section>
          </div>
        </div>
        <section className="site-faq recruit-shell recruit-faq" aria-labelledby="pilot-faq-title">
          <h2 id="pilot-faq-title">{c.faqTitle}</h2>
          <div>
            {c.faqQ.map((question, i) => (
              <details key={question}>
                <summary>{question}<span aria-hidden="true">+</span></summary>
                <p>{c.faqA[i]}</p>
              </details>
            ))}
          </div>
        </section>
      </main>
      <footer className={'recruit-footer' + (!received && outsideApplication ? ' recruit-footer-with-cta' : '')}>
        <div className="recruit-shell">
          <div className="recruit-footer-links">
            <a href={'/?lang=' + lang}>{c.home}</a>
            <a href={'/guide?lang=' + lang}>{c.guide}</a>
            <a href={'/login?lang=' + lang}>{c.signIn}</a>
            <SeoToolLinks lang={lang} />
            <a href={'/privacy?lang=' + lang}>{c.privacyLink}</a>
            <a href={'/terms?lang=' + lang}>{lang === 'zh' ? '服务条款' : lang === 'th' ? 'ข้อกำหนดการให้บริการ' : 'Terms'}</a>
          </div>
          <span>© {new Date().getUTCFullYear()} MCar Lead</span>
          <div className="site-operator">
            <span>{site.operator}</span>
            <a href={'mailto:' + supportEmail}>{supportEmail}</a>
            {lineUrl && <a href={lineUrl} target="_blank" rel="noopener noreferrer"
              onClick={() => trackEvent('pilot_line_click', {lang, source: 'footer'})}>LINE</a>}
          </div>
        </div>
      </footer>
      {!received && outsideApplication && (
        <div className="recruit-mobile-cta">
          <strong>{c.mobileOffer}</strong>
          <a className="site-button" href="#application" onClick={event => jumpToApplication(event, 'sticky')}>
            {c.mobileApply}<ArrowRight size={16} aria-hidden="true"/>
          </a>
        </div>
      )}
    </div>
  );
}
