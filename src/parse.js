// Shared parser: identical code is pasted into the app.
function buildLines(items){
  // items: {s,x,y,w,h} in PDF units (y up). Group into lines by y.
  const it=items.filter(i=>i.s.trim()).sort((a,b)=>b.y-a.y||a.x-b.x);
  const lines=[];
  for(const i of it){
    let L=lines.find(l=>Math.abs(l.y-i.y)<Math.max(2.5,i.h*0.45));
    if(!L){L={y:i.y,h:i.h,parts:[]};lines.push(L)}
    L.parts.push(i);L.h=Math.max(L.h,i.h);
  }
  lines.sort((a,b)=>b.y-a.y);
  return lines.map(l=>{
    l.parts.sort((a,b)=>a.x-b.x);
    let t='',end=null;
    for(const p of l.parts){ if(end!==null&&p.x-end>1.2&&!t.endsWith(' '))t+=' '; t+=p.s; end=p.x+p.w; }
    const x0=Math.min(...l.parts.map(p=>p.x)),x1=Math.max(...l.parts.map(p=>p.x+p.w));
    return {t:t.replace(/\.{2,}/g,'.').replace(/\s+\./g,'.').replace(/\s+/g,' ').trim(),y:l.y,h:l.h,x0,x1};
  });
}
const JUNK=/postag|drugdoses|ordors|orclers|^page \d+$|^\$/i;
const NOTNAME=/^(IV|IM|SC|NG|PR|Adult|Neonate|Max|Note|Dose|Rescue|Oral|Infusion|Children|Child|Usual|Then|See|Also|Or|And|If|Give|Repeat|Level|Mild|Moderate|Severe|Prophylaxis|Treatment|Loading|Maintenance|Test|Premed|Post|Pre|Inanimate|Live|Dilute|Use|Bolus|Not)\b/;
function headOf(t){
  if(/^l[a-z]/.test(t))t='I'+t.slice(1);   // OCR: capital I read as l
  // "Calcium gluconate. 10% ..." -> "Calcium gluconate"
  const m=t.match(/^([A-Z][^.:;]{1,70}?)\s?\.(\s|$)/);
  if(!m)return null;
  const n=m[1].trim();
  if(NOTNAME.test(n))return null;
  if(/^[A-Z0-9]{1,4}$/.test(n))return null;          // IV. SC.
  if(/\d(mg|mcg|ml|g|u)\b/i.test(n))return null;      // dose fragment
  if(!/[a-z]{3}/.test(n))return null;
  if((n.match(/\(/g)||[]).length!==(n.match(/\)/g)||[]).length)return null;
  return n;
}
function parse(pages){
  const out=[];let cur=null;
  for(const pg of pages){
    for(const l of buildLines(pg.items)){
      if(!l.t||JUNK.test(l.t))continue;
      const head=/^[A-Z][A-Z ,&\-()]{4,}$/.test(l.t)?null:headOf(l.t);
      if(head&&/^l[a-z]/.test(l.t))l.t='I'+l.t.slice(1);
      const section=/^[A-Z][A-Z ,&\-():]{5,}$/.test(l.t);
      if(head||section||!cur){
        cur={n:head||(section?l.t:l.t.slice(0,40)),sec:section,p:pg.num,t:l.t,box:[{p:pg.num,y0:l.y-l.h*0.3,y1:l.y+l.h,x0:l.x0,x1:l.x1}]};
        out.push(cur);
      }else{
        cur.t=(cur.t.endsWith('-')?cur.t.slice(0,-1):cur.t+' ')+l.t;
        let b=cur.box[cur.box.length-1];
        if(b.p===pg.num){b.y0=Math.min(b.y0,l.y-l.h*0.3);b.x0=Math.min(b.x0,l.x0);b.x1=Math.max(b.x1,l.x1);}
        else cur.box.push({p:pg.num,y0:l.y-l.h*0.3,y1:l.y+l.h,x0:l.x0,x1:l.x1});
      }
    }
  }
  return out.filter(e=>!e.sec||e.t.length>e.n.length);
}
if(typeof module!=='undefined')module.exports={parse,buildLines};
