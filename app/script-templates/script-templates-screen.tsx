'use client';

import { useState } from 'react';
import {
  renderScriptTemplate, scriptFields, scriptScenarios, scriptTemplates, scriptTemplatesCopy,
  type ScriptScenario, type ScriptTemplateInput,
} from '../../lib/script-templates-copy';
import type { Locale } from '../../lib/types';
import { SeoToolCopyAction, SeoToolScreen } from '../seo-tool-screen';
import { leadGuideStrip } from '../../lib/tool-guide-copy';
import { useSiteLanguage } from '../site-shared';
import '../script-templates.css';

export default function ScriptTemplatesScreen({ initialLang }: { initialLang: Locale }) {
  const { lang, change } = useSiteLanguage(initialLang, { syncMetadata: true });
  const copy = scriptTemplatesCopy[lang];
  const [input, setInput] = useState<Partial<ScriptTemplateInput>>({});
  const [scenario, setScenario] = useState<ScriptScenario>('all');
  const templates = scenario === 'all' ? scriptTemplates : scriptTemplates.filter((template) => template.scenario === scenario);

  return (
    <SeoToolScreen id="script-templates" lang={lang} onLanguageChange={change} copy={copy} utmSource="seo_line_scripts"
      guideStrip={leadGuideStrip[lang]}>
      <section className="calculator-inputs" aria-labelledby="script-inputs-title">
        <h2 id="script-inputs-title">{copy.inputsTitle}</h2>
        <div className="script-fields">
          {scriptFields.map((field) => (
            <label key={field}>
              {copy.labels[field]}
              <input type="text" value={input[field] ?? ''} placeholder={copy.fallback[field]} maxLength={80}
                onChange={({ currentTarget: { value } }) => setInput((previous) => ({ ...previous, [field]: value }))} />
            </label>
          ))}
        </div>
      </section>
      <section aria-labelledby="script-library-title">
        <h2 id="script-library-title">{copy.libraryTitle}</h2>
        <div className="script-filters" role="group" aria-labelledby="script-library-title">
          {scriptScenarios.map((key) => (
            <button key={key} type="button" aria-pressed={scenario === key} onClick={() => setScenario(key)}>
              {copy.scenarios[key]}
            </button>
          ))}
        </div>
        <div className="script-grid">
          {templates.map((template) => {
            const { title, text } = renderScriptTemplate(template, lang, input);
            return (
              <article key={template.id} className="script-card">
                <h3>{title}</h3>
                <p>{text}</p>
                <SeoToolCopyAction text={text} label={copy.copyBtn} success={copy.copiedMsg} />
              </article>
            );
          })}
        </div>
      </section>
    </SeoToolScreen>
  );
}
