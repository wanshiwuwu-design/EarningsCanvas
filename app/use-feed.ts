import { useEffect,useRef,useCallback,useState } from "react";
import { validateCompany } from "../feed/check.mjs";
import baseline from "../feed/manifest.json";
import annual from "./annual-financials.json";
import quarterly from "./quarterly-financials.json";

const base="https://raw.githubusercontent.com/wanshiwuwu-design/EarningsCanvas/main/";
const storageKey="earningscanvas-feed-2";
type Preview={quarter:number;fiscalYear:number;revenue:number;netIncome:number};
type Manifest={schema:number;snapshot:string;checkedAt:string|null;hashes:{annual:string;quarterly:string};companies:Record<string,{state:string;lastSuccess:string|null;preview?:Preview}>};
type Bundle={manifest:Manifest; annual:typeof annual; quarterly:typeof quarterly};
const initial:Bundle={manifest:baseline,annual,quarterly};
const ids=Object.keys(quarterly.companies) as (keyof typeof quarterly.companies)[];
async function digest(s:string){
  const bytes=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(s));
  return Array.from(new Uint8Array(bytes),v=>v.toString(16).padStart(2,"0")).join("");
}
async function getText(path:string){
  if(location.protocol==="https:"||location.protocol==="http:"){
    try{
      const res=await fetch("/earnings/"+path.split("/").pop(),{cache:"no-cache",signal:AbortSignal.timeout(11000)});
      if(res.ok&&res.headers.get("Content-Type")?.includes("application/json")){
        const raw=await res.text();if(raw.length<=3000000)return raw;
      }
    }catch{}
  }
  const url=base+path+"?v="+Math.floor(Date.now()/60000);
  const res=await fetch(url,{cache:"no-store",credentials:"omit",referrerPolicy:"no-referrer",signal:AbortSignal.timeout(16000)});
  if(!res.ok)throw Error("Feed "+res.status);
  const raw=await res.text();
  if(raw.length>3000000)throw Error("Oversized feed");
  return raw;
}
async function checkBundle(m:Manifest,current:Bundle,cache?:Bundle):Promise<Bundle>{
  if(m.schema!==2||m.snapshot<current.manifest.snapshot||(m.checkedAt||"")<(current.manifest.checkedAt||"")||!ids.every(id=>m.companies[id]))throw Error("Stale feed");
  const datasets=await Promise.all((["annual","quarterly"] as const).map(async k=>{
    if(m.hashes[k]===current.manifest.hashes[k])return current[k];
    const raw=cache?JSON.stringify(cache[k],null,2)+"\n":await getText("app/"+k+"-financials.json");
    if((await digest(raw))!==m.hashes[k])throw Error("Feed version changed");
    const obj=JSON.parse(raw);
    if(obj.snapshot!==m.snapshot)throw Error("Mixed snapshots");
    for(const id of ids)validateCompany(obj.companies[id],id,k,current[k].companies[id]);
    return obj;
  }));
  return {manifest:m,annual:datasets[0],quarterly:datasets[1]};
}
export function useFeed(){
  const [feed,setFeed]=useState(initial);
  const [state,setState]=useState<"idle"|"sync"|"ready"|"offline">("idle");
  const current=useRef(initial),busy=useRef(false),lastTry=useRef(0);
  const sync=useCallback(async()=>{
    if(busy.current)return;
    busy.current=true;lastTry.current=Date.now();setState("sync");
    try{
      const m=JSON.parse(await getText("feed/manifest.json")) as Manifest;
      const next=await checkBundle(m,current.current);
      current.current=next;setFeed(next);setState("ready");
      try{localStorage.setItem(storageKey,JSON.stringify(next));}catch{}
    }catch{setState("offline");}finally{busy.current=false;}
  },[]);
  useEffect(()=>{
    let disposed=false;
    (async()=>{
      try{
        const cached=JSON.parse(localStorage.getItem(storageKey)||"null") as Bundle|null;
        if(cached){
          const verified=await checkBundle(cached.manifest,current.current,cached);
          if(!disposed&&!busy.current){current.current=verified;setFeed(verified);}
        }
      }catch{}
      if(!disposed)void sync();
    })();
    const visible=()=>{if(!document.hidden&&Date.now()-lastTry.current>=15*60000)void sync();};
    const timer=setInterval(visible,15*60000);
    document.addEventListener("visibilitychange",visible);
    window.addEventListener("online",sync);
    return ()=>{disposed=true;clearInterval(timer);document.removeEventListener("visibilitychange",visible);window.removeEventListener("online",sync);};
  },[sync]);
  return {feed,state,sync};
}
