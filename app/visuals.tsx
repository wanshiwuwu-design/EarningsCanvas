import type { ReactNode } from "react";
const paths={
 sync:"M20 5v6h-6 M4 19v-6h6 M5 8a8 8 0 0 1 13-2l2 3 M19 16A8 8 0 0 1 6 18l-2-3",
 edit:"M4 20h4L20 8l-4-4L4 16v4M13 7l4 4M13 20h7",
 search:"M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0M15 15l6 6",
 photo:"M3 5h18v14H3zM3 16l5-5 5 5 3-3 5 5M16 9h.2",
 file:"M5 3h10l4 4v14H5zM14 3v5h5M9 12h6M9 16h5",
 line:"M3 3v17h18M7 14l4-5 4 3 6-8",
 table:"M3 4h18v16H3zM3 9h18M3 14h18M10 9v11",
 flow:"M4 4v16M20 3v7M20 14v7M4 8c10 0 7-2 16-2M4 13c9 0 7 5 16 5",
};
export function Icon({name}:{name:keyof typeof paths}){
return <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={paths[name]}/></svg>
}
export function Spark({data,color}:{data:number[];color:string}){
 const lo=Math.min(...data),span=Math.max(...data)-lo||1;
 const d=data.map((x,i)=>(i?"L":"M")+(2+i*96/(data.length-1||1)).toFixed(2)+" "+(27-23*(x-lo)/span).toFixed(2)).join(" ");
 return <svg aria-hidden="true" viewBox="0 0 100 32" preserveAspectRatio="none" fill="none" className="spark"><path d={d+" L98 31 L2 31 Z"} fill={color} opacity=".08"/><path stroke={color} d={d} strokeWidth="2.1" strokeLinejoin="round" strokeLinecap="round"/></svg>
}
export function Mark({id,code,logo}:{id:string;code:string;logo?:string}){
 const marks:Record<string,ReactNode>={
 aapl:<svg viewBox="0 0 24 24" fill="currentColor"><path d="M17.1 12.6c0-2 1.4-3.3 2.1-3.8-1.2-1.8-3.1-2.1-3.8-2.1-1.6-.2-3 1-3.9 1-.8 0-2.1-1-3.4-.9C5.2 6.8 3 9.4 3 13c0 3.6 2.9 9.3 5.1 9.3 1.2 0 2.1-.8 3.6-.8 1.5 0 2.2.8 3.6.8 1.7 0 3.5-2.9 4.4-5.3-1.6-.8-2.6-2.4-2.6-4.4zM15.9 1.5c-2.5.2-4.6 2.3-4.4 4.9 2.5.2 4.6-2.5 4.4-4.9z"/></svg>,
 meta:<svg viewBox="0 0 28 24"><path stroke="#0866ff" fill="none" strokeWidth="3" d="M14 12C11 8 9 4 6 6S0 18 5 19C11 20 15 4 20 5S29 18 23 19Q19 20 14 12Z"/></svg>,
 amzn:<b style={{color:"#111",font:"bold 25px Georgia",borderBottom:"3px solid #f8a722",borderRadius:"40%"}}>a</b>,
 tsla:<b style={{color:"#dc2437",font:"bold 23px Georgia"}}>T</b>,
 intc:<b style={{color:"#0071c5"}}>intel</b>,
 tsm:<b style={{color:"#bb3232"}}>tsmc</b>,
 avgo:<svg viewBox="0 0 28 28"><circle cx="14" cy="14" r="13" fill="#cb1138"/><path d="M2 14Q10 23 14 9Q18 23 26 14" fill="none" stroke="#fff" strokeWidth="2.3"/></svg>,
 };
 return <span className={"mark "+id}>{logo?<img alt="" src={logo}/>:marks[id]||<b>{code.split(".")[0]}</b>}</span>
}
