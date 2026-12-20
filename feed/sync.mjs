import {applyReleases} from './official.mjs';
import {comparePublicRelease} from './secondary.mjs';
import {execFileSync} from 'node:child_process';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {setTimeout as sleep} from 'node:timers/promises';
import {mergeFacts} from './finance.mjs';
import {mergeTaiwan,TWSE_URL} from './taiwan.mjs';
import {validateCompany} from './check.mjs';

const [af,qf,mf]=['../app/annual-financials.json','../app/quarterly-financials.json','./manifest.json'].map(p=>new URL(p,import.meta.url));
const read=async f=>JSON.parse(await readFile(f,'utf8'));
const [A,Q]=await Promise.all([read(af),read(qf)]);
const ids=Object.keys(Q.companies);
if(ids.length!==12||Object.keys(A.companies).length!==12)throw Error('Incomplete baseline');
const queue=await read(new URL('./official.json',import.meta.url));
if(queue.rows.some(r=>!Array.isArray(r)||!ids.includes(r[0])))throw Error('Invalid release ID');
const init=process.argv.includes('--baseline');
const validate=process.argv.includes('--check');
const previous=init?{}:await read(mf);
const checkedAt=init?null:new Date().toISOString();
const statuses={};
const sha=s=>createHash('sha256').update(s).digest('hex');
const json=o=>JSON.stringify(o,null,2)+'\n';
let changed=false,failed=0;
const ua=process.env.SEC_USER_AGENT||'EarningsCanvas 264084991+wanshiwuwu-design@users.noreply.github.com (https://github.com/wanshiwuwu-design/EarningsCanvas/issues)';
let bulkDir,bulkError;
async function financials(cik){
  if(!bulkDir){
    try{return await load('https://data.sec.gov/api/xbrl/companyfacts/CIK'+cik+'.json');}
    catch(e){
      console.log('SEC primary source: '+e.message+'; trying official nightly archive');
      bulkDir=await mkdtemp(tmpdir()+'/earnings-bulk-');
      try{execFileSync('python3',['feed/bulk.py'],{timeout:360000,stdio:'inherit',env:{PATH:process.env.PATH,BULK_DIR:bulkDir,SEC_USER_AGENT:ua}});}
      catch{bulkError=true;}
    }
  }
  if(bulkError)throw Error('SEC archive unavailable');
  return read(bulkDir+'/CIK'+cik+'.json');
}
async function load(url){
  for(let i=0;i<3;i++){
    if(i)await sleep(i*6000);
    try{
      const res=await fetch(url,{headers:{'User-Agent':ua,'Accept':'application/json'},signal:AbortSignal.timeout(24000)});
      if(!res.ok)throw Error('HTTP '+res.status);
      return await res.json();
    }catch(e){if(i===2||e.message==='HTTP 403')throw e;}
  }
}
// Flag a newer filed period even when XBRL tags change and the parser skips it.
function lagging(facts,a,q){
  const dates={};
  for(const tag of Object.values(facts.facts['us-gaap'])){
    for(const series of Object.values(tag.units||{})) for(const fact of series){
      if(!['10-K','10-Q'].includes(fact.form)||!fact.start||!fact.end)continue;
      const span=(Date.parse(fact.end)-Date.parse(fact.start))/86400000;
      if(fact.end>fact.filed||!(span>=76&&span<381))continue;
      if(fact.end>q.records.at(-1).endDate||(fact.form==='10-K'&&fact.end>a.records.at(-1).endDate))
        dates[fact.end]=(dates[fact.end]||0)+1;
    }
  }
  return Object.values(dates).some(n=>n>=5);
}
for(const id of ids){
  let a=A.companies[id],q=Q.companies[id];
  validateCompany(a,id,'annual');validateCompany(q,id,'quarterly');
  if(validate)continue;
  if(init){statuses[id]={state:'baseline',lastSuccess:null};continue;}
  const official=applyReleases(id,a,q,queue.rows);
  const imported=official.annual.records.at(-1).endDate!==a.records.at(-1).endDate||official.quarterly.records.at(-1).endDate!==q.records.at(-1).endDate;
  if(imported){
    a=A.companies[id]=official.annual;q=Q.companies[id]=official.quarterly;
    console.log('Verified release imported:',id,q.records.at(-1).id,a.records.at(-1).fiscalYear);
    changed=true;
  }
  try{
    const source=id==='tsm'?await load(TWSE_URL):await financials(a.cik);
    const {annual,quarterly}=id==='tsm'?mergeTaiwan(a,q,source):mergeFacts(id,a,q,source);
    if(id!=='tsm'&&(!Object.keys(source.facts['us-gaap']).length||lagging(source,annual,quarterly)))throw Error('Missing or pending financials');
    validateCompany(annual,id,'annual',a);validateCompany(quarterly,id,'quarterly',q);
    if(json(annual)!==json(a)||json(quarterly)!==json(q)){
      A.companies[id]=annual;Q.companies[id]=quarterly;changed=true;
    }
    statuses[id]={state:'ok',lastSuccess:checkedAt};
    console.log(id,quarterly.records.at(-1).id,annual.records.at(-1).fiscalYear);
  }catch(e){
    if(imported){
      statuses[id]={state:'official',lastSuccess:checkedAt};
      continue;
    }
    if(id!=='tsm'){
      try{
        await sleep(1600);
        const result=await comparePublicRelease(id,q);
        statuses[id]={...result,lastSuccess:checkedAt};
        console.log(id,q.records.at(-1).id,result.state,'EDGAR unavailable');
        continue;
      }catch(error){console.log('Needs verification:',id,error.message);}
    }
    failed++;
    statuses[id]={state:'retained',lastSuccess:previous.companies?.[id]?.lastSuccess||null,preview:previous.companies?.[id]?.preview};
    console.error('::warning::'+id+' retained previous data: '+e.message);
  }
  if(!bulkDir)await sleep(1100);
}
if(bulkDir)await rm(bulkDir,{recursive:true,force:true});
if(changed)A.snapshot=Q.snapshot=checkedAt.slice(0,10);
const hashes={annual:sha(json(A)),quarterly:sha(json(Q))};
if(validate){
  if(previous.hashes.annual!==hashes.annual||previous.hashes.quarterly!==hashes.quarterly)throw Error('Data fingerprint mismatch');
  console.log('Verified all annual and quarterly series');
}else{
  if(changed)await Promise.all([writeFile(af,json(A)),writeFile(qf,json(Q))]);
  await writeFile(mf,json({schema:2,checkedAt,snapshot:A.snapshot,hashes,companies:statuses}));
  if(failed)console.error('::warning::'+failed+' of 12 companies could not refresh');
  if(failed===ids.length)process.exitCode=2;
}
