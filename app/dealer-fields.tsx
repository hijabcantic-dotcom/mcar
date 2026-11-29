'use client';

import {useState} from 'react';
import {dealerCopy} from '../lib/dealer-copy';
import {mobileCopy} from '../lib/mobile-copy';
import {translate} from '../lib/i18n';
import type {Lead,Locale} from '../lib/types';

export function StatusFollowUpFields({lead,lang,draft}:{lead:Lead;lang:Locale;draft?:Record<string,unknown>}){
 const d=dealerCopy[lang];
 const [choice,setChoice]=useState(String(draft?.followUp??(lead.nextTask||lead.nextFollowUpAt?'':'keep')));
 const originalAt=lead.nextFollowUpAt?new Date(lead.nextFollowUpAt+7*3600000).toISOString().slice(0,16):'';
 const at=draft&&choice==='update'?typeof draft.nextAt==='string'?draft.nextAt.slice(0,16):'':originalAt;
 return <>
  <label className="field"><span>{d.optionalNote}</span><textarea name="note" defaultValue={String(draft?.note??'')} rows={2} maxLength={600}/></label>
  <label className="field"><span>{d.followChoice}</span><select name="followUp" required value={choice} onChange={event=>setChoice(event.target.value)}>
   <option value="" disabled>{d.selectFollow}</option><option value="keep">{d.keep}</option>
   <option value="complete">{d.complete}</option><option value="update">{d.update}</option>
  </select></label>
  {choice==='update'&&<>
   <label className="field"><span>{translate(lang,'next')}</span><input name="next" maxLength={200} required defaultValue={String(draft?.next??lead.nextTask)}/></label>
   <label className="field"><span>{mobileCopy[lang].nextDate}</span><input type="datetime-local" name="nextAt" defaultValue={at}/></label>
  </>}
 </>;
}
