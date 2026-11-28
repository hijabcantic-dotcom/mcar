import type {BusinessState,Lead} from './types';
export function statementView(data:BusinessState,period:string){
 const invoice=data.invoices.find(i=>i.period===period),rows=data.leads.filter(l=>l.period===period);
 const eligible=(l:Lead)=>l.source==='platform'&&l.quality==='valid'&&l.consent&&!l.duplicateOf;
 const accepted=invoice?invoice.lines:rows.filter(l=>eligible(l)&&l.billing==='accepted');
 const leadTotal=invoice?.leadTotal??accepted.reduce((sum,l)=>sum+l.price,0),subscription=invoice?.subscription??(data.sampleMode?5000:data.pricing?.subscription||0);
 const charges=new Map(accepted.map(line=>[line.id,line.price]));
 const rowFee=(l:Lead)=>charges.get(l.id)??0;
 const included=(l:Lead)=>charges.has(l.id);
 const unitPrice=accepted.length&&accepted.every(line=>line.price===accepted[0].price)?accepted[0].price:null;
 const identity=(l:Lead)=>invoice?.lines.find(x=>x.id===l.id)||l;
 return {period,invoice,rows,accepted,leadTotal,subscription,total:invoice?.total??subscription+leadTotal,rowFee,included,unitPrice,identity};
}
