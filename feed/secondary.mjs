// Public statement cross-check. Never infer ASC 606 contract revenue from
// Berkshire's total revenue, or use a different provider's standardised profit.
export async function comparePublicRelease(id,company) {
  const ticker=id==='goog'?'googl':id==='brk'?'brk.b':id;
  const url='https://stockanalysis.com/stocks/'+ticker+'/financials/income-statement/?p=quarterly';
  const response=await fetch(url,{signal:AbortSignal.timeout(18000),headers:{'User-Agent':'EarningsCanvas/2.0 (+https://github.com/wanshiwuwu-design/EarningsCanvas/issues)'}});
  if(!response.ok)throw Error('Statement page HTTP '+response.status);
  const html=await response.text();
  const rows=Array.from(html.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi),m=>Array.from(m[1].matchAll(/<t[dh]\b[^>]*>([\s\S]*?)<\/t[dh]>/gi),v=>v[1].replace(/<!--[\s\S]*?-->/g,'').replace(/<[^>]*>/g,'').replace(/&nbsp;/g,' ').trim()));
  const field=key=>rows.find(r=>r[0]?.toLowerCase()===key)?.[1];
  const q=company.records.at(-1);
  const period=field('fiscal quarter');
  const num=key=>Number(field(key)?.replaceAll(',',''));
  if(!period||!period.includes('Q'+q.quarter+' '+q.fiscalYear))throw Error('Check new period or source: '+String(period).slice(0,20));
  if(!/millions USD/i.test(html))throw Error('Check source currency');
  const metrics=id==='brk'?['net income']:['revenue','net income'];
  for(const k of metrics){
    const expected=(k==='revenue'?q.revenue:q.netIncome)*1000;
    if(!(Math.abs(num(k)-expected)<1.1))throw Error('Verify '+k+' for '+id+': '+num(k));
  }
  return 'crosscheck';
}
