import {validateCompany} from './check.mjs';
export function applyReleases(id,annual,quarterly,items,now=new Date()){
  const a={...annual,records:[...annual.records]},q={...quarterly,records:[...quarterly.records]};
  if(!Array.isArray(items))throw Error('Missing rows');
  for(const row of items.filter(r=>r[0]===id)){
    if(id==='tsm'||row.length!==15)throw Error('Check filing format');
    const [,fy,n,startDate,endDate,filedDate,accession,rev,cost,op,tax,net,ex,sourceUrl,form]=row;
    if(!Number.isInteger(fy)||![0,1,2,3,4].includes(n))throw Error('Invalid reporting period');
    const c=n?q:a,prior=c.records.at(-1);
    const key=fy*4+n;
    if(n?key<=prior.fiscalYear*4+prior.quarter:fy<=prior.fiscalYear)continue;
    const validDate=d=>typeof d==='string'&&/^\d{4}-\d\d-\d\d$/.test(d)&&new Date(d).toISOString().slice(0,10)===d;
    const span=(Date.parse(endDate)-Date.parse(startDate))/86400000+1;
    if(![startDate,endDate,filedDate].every(validDate)||endDate>filedDate||Date.parse(filedDate)>now.getTime()||
       Date.parse(startDate)-Date.parse(prior.endDate)!==86400000||(n?span<77||span>105:span<350||span>380))throw Error('Invalid or non-contiguous dates');
    const filingCik=String(Number(c.cik));
    if(!/^\d{10}-\d{2}-\d{6}$/.test(accession)||!sourceUrl.startsWith('https://www.sec.gov/Archives/edgar/data/'+filingCik+'/'+accession.replaceAll('-','')+'/')||
       !/^https:\/\/www\.sec\.gov\/Archives\/edgar\/data\/\d+\/\d+\/[a-zA-Z0-9_.-]+\.html?$/.test(sourceUrl)||
       !(n===0||n===4?['10-K','8-K']:['10-Q','8-K']).includes(form))throw Error('Invalid filing source');
    if(!ex||Array.isArray(ex)||![rev,cost,op,tax,net,...Object.values(ex)].every(Number.isFinite)||
        Math.abs(rev-cost-op-Object.values(ex).reduce((s,v)=>s+v,0))>.01)throw Error('Check totals and units');
    const record={fiscalYear:fy,endDate,filedDate,accession,filingCik,form,sourceUrl,
      revenue:rev/1000,costRevenue:cost/1000,grossProfit:(rev-cost)/1000,operatingIncome:op/1000,
      operatingExpenses:(rev-cost-op)/1000,incomeTax:tax/1000,netIncome:net/1000,otherIncome:(net+tax-op)/1000,
      expenses:Object.entries(ex).map(([name,v])=>({name,value:v/1000})),
      ...(id==='brk'?{pretaxIncome:op/1000}:{}),
      ...(n?{quarter:n,startDate,id:fy+'-q'+n,dataStatus:'reported'}:{})};
    c.records=[...c.records,record].slice(n?-20:-15);
    validateCompany(c,id,n?'quarterly':'annual',n?quarterly:annual);
  }
  return {annual:a,quarterly:q};
}
