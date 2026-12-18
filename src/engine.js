// Dose engine: pure functions, no DOM. Tested in Node (test/engine.test.js).
const FREQ_Q={4:'4-hourly',6:'QID · 6-hourly',8:'TDS · 8-hourly',12:'BD · 12-hourly',24:'OD · once daily',36:'every 36 h',48:'every 48 h',72:'every 72 h'};
const FREQ_N={1:'OD · once daily',2:'BD · 12-hourly',3:'TDS · 8-hourly',4:'QID · 6-hourly',5:'5× daily',6:'4-hourly (6× daily)'};
const UNIT_SCALE={mcg:0.001,mg:1,g:1000};

function ageToDays(val,unit){
  const v=parseFloat(val);if(!(v>=0))return null;
  return v*({y:365.25,m:30.44,w:7,d:1}[unit]||365.25);
}
function bsaMosteller(wKg,hCm){return wKg>0&&hCm>0?Math.sqrt(wKg*hCm/3600):null}

function applies(r,ageD,w){
  if(ageD!=null){if(r.amin!=null&&ageD<r.amin)return false;if(r.amax!=null&&ageD>=r.amax)return false}
  if(w!=null){if(r.wmin!=null&&w<r.wmin)return false;if(r.wmax!=null&&w>r.wmax)return false}
  return true;
}
const cap=(x,m)=>m!=null&&x>m?m:x;
// round to the precision shown, so per-day = shown per-dose × doses
function rd(x){return x>=100?Math.round(x):x>=10?Math.round(x*10)/10:x>=1?Math.round(x*100)/100:+x.toPrecision(2)}
function rng(lo,hi){lo=rd(lo);if(hi!=null)hi=rd(hi);return hi==null||Math.abs(hi-lo)<1e-9?[lo]:[lo,hi]}

// Returns {rows:[{lab,per:[..],day:[..]|null,capped,why}], warn:[], basis, needs}
function compute(r,w,ageD,bsa){
  const out={rows:[],warn:[],basis:basis(r)};
  const v=r.v||[];const lo=v[0],hi=v.length>1?v[1]:null;
  if(r.t==='fixed'){
    for(const b of r.bands){
      const ok=(ageD==null||((b.amin==null||ageD>=b.amin)&&(b.amax==null||ageD<b.amax)))&&(w==null||((b.wmin==null||w>=b.wmin)&&(b.wmax==null||w<b.wmax)));
      const d=Array.isArray(b.d)?b.d:[b.d];
      out.rows.push({lab:b.txt||bandLabel(b),per:d,day:r.fq?d.map(x=>x*24/r.fq):null,fq:r.fq,match:ok&&(ageD!=null||w!=null)});
    }
    return out;
  }
  if(r.t==='m2'){
    if(!bsa){out.needs='height';return out}
    for(const q of r.q){const per=rng(cap(lo*bsa,r.mx),hi!=null?cap(hi*bsa,r.mx):null);
      out.rows.push({lab:r.fl||FREQ_Q[q]||('every '+q+' h'),per,day:q<=24?per.map(x=>x*24/q):null,capped:r.mx!=null&&lo*bsa>r.mx,why:r.mx!=null?(r.ad?'adult dose':'max'):null})}
    out.bsa=bsa;return out;
  }
  if(w==null){out.needs='weight';return out}
  if(r.t==='inf'){
    out.rows.push({lab:'Rate',per:rng(lo*w,hi!=null?hi*w:null),unitSuffix:'/'+r.per,inf:true});return out;
  }
  if(r.t==='once'){
    const a=lo*w,b=hi!=null?hi*w:null;
    out.rows.push({lab:r.fl||'Stat / single dose',per:rng(cap(a,r.mx),b!=null?cap(b,r.mx):null),day:null,capped:r.mx!=null&&(b??a)>r.mx,why:r.ad?'adult dose':'max'});
    return out;
  }
  if(r.t==='dose'){
    const a=lo*w,b=hi!=null?hi*w:null;
    for(const q of r.q){
      const nd=q<=24?24/q:null;
      let pa=cap(a,r.mx),pb=b!=null?cap(b,r.mx):null,capped=r.mx!=null&&(b??a)>r.mx,why=capped?(r.ad?'adult dose':'max per dose'):null;
      if(r.md!=null&&nd){const lim=r.md/nd;if((pb??pa)>lim+1e-9){capped=true;why='max per day';pa=Math.min(pa,lim);if(pb!=null)pb=Math.min(pb,lim)}}
      const per=rng(pa,pb);
      out.rows.push({lab:r.fl||FREQ_Q[q]||('every '+q+' h'),per,day:nd?per.map(x=>x*nd):null,capped,why});
    }
  }
  if(r.t==='day'){
    let da=lo*w,db=hi!=null?hi*w:null,dcap=false;
    if(r.md!=null){if((db??da)>r.md)dcap=true;da=cap(da,r.md);if(db!=null)db=cap(db,r.md)}
    for(const n of r.n){
      let pa=da/n,pb=db!=null?db/n:null,capped=dcap,why=dcap?'max per day':null;
      if(r.mx!=null&&(pb??pa)>r.mx){capped=true;why='max per dose';pa=Math.min(pa,r.mx);if(pb!=null)pb=Math.min(pb,r.mx)}
      const per=rng(pa,pb);
      out.rows.push({lab:FREQ_N[n]||(n+'× daily'),per,day:per.map(x=>x*n),capped,why});
    }
  }
  if(r.mdk!=null&&w){for(const row of out.rows){if(row.day&&row.day[row.day.length-1]/w>r.mdk+1e-9)out.warn.push(row.lab+': daily total is above '+r.mdk+' mg/kg/day')}}
  return out;
}
function bandLabel(b){const p=[];if(b.wmin!=null)p.push('>'+Math.round(b.wmin)+' kg');if(b.wmax!=null)p.push('≤'+Math.round(b.wmax)+' kg');return p.join(' ')}

function num(x){
  if(x>=100)return String(Math.round(x));
  if(x>=10)return String(Math.round(x*10)/10);
  if(x>=1)return String(Math.round(x*100)/100);
  return String(+x.toPrecision(2));
}
function fmtAmt(arr,u){
  if(u==='units'){
    const f=x=>x>=1e6?(+(x/1e6).toPrecision(3))+' million':Math.round(x/1000)*1000>=1000?Math.round(x).toLocaleString('en-US'):String(Math.round(x));
    return arr.map(f).join('–')+' units';
  }
  if(u==='mcg'&&arr[arr.length-1]>=1000)return arr.map(x=>num(x/1000)).join('–')+' mg';
  if(u==='mg'&&arr[arr.length-1]>=1000)return arr.map(x=>num(x)).join('–')+' mg ('+arr.map(x=>num(x/1000)).join('–')+' g)';
  return arr.map(num).join('–')+' '+u;
}
function basis(r){
  const v=r.v||[];const s=v.length>1?v[0]+'–'+v[1]:v[0];const u=r.u;
  const unit=u==='units'?' units':' '+u;
  const capT=x=>u==='mg'&&x>=1000?num(x/1000)+' g':fmtAmt([x],u);
  const caps=[];if(r.mx!=null)caps.push((r.ad?'adult ':'max ')+capT(r.mx)+(r.ad?'':'/dose'));if(r.md!=null)caps.push('max '+capT(r.md)+'/day');
  let b='';
  if(r.t==='dose')b=s+unit+'/kg/dose '+r.q.map(q=>q<=24?(24/q===1?'daily':q+'H'):q+'H').join(' or ');
  else if(r.t==='day')b=s+unit+'/kg/day '+(r.n.length===1&&r.n[0]===1?'once daily':'in '+r.n.join(' or ')+' divided doses');
  else if(r.t==='once')b=s+unit+'/kg '+(r.fl||'stat');
  else if(r.t==='m2')b=s+unit+'/m² '+r.q.map(q=>q+'H').join(' or ');
  else if(r.t==='inf')b=s+unit+'/kg/'+r.per;
  else if(r.t==='fixed')b='Fixed dose (not per kg)';
  return b+(caps.length?' ('+caps.join(', ')+')':'');
}
if(typeof module!=='undefined')module.exports={compute,applies,ageToDays,bsaMosteller,fmtAmt,num,basis,FREQ_Q,FREQ_N};
