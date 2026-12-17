// Weight-based dose maths. Only clean numbers are calculated; OCR-damaged figures are left alone.
const MASS={mcg:0.001,mg:1,g:1000};
function fmt(v){
  if(v>=100)return String(Math.round(v));
  if(v>=10)return String(Math.round(v*10)/10);
  return String(+v.toPrecision(2));
}
function normUnits(t){
  // common OCR unit slips that cannot be anything else
  return t.replace(/(mc?g|ml|u)\s?(?:l|I|\/)\s?(?:kg|l<g|I<g|k9)\b/g,'$1/kg').replace(/(\d)\s?rng\b/g,'$1mg').replace(/(\d)\s?rnl\b/g,'$1ml').replace(/(\d)\s?rncg\b/g,'$1mcg');
}
const DOSE=/(?<![\w.])(\d+(?:\.\d+)?)(?:\s?-\s?(\d+(?:\.\d+)?))?\s?(mcg|mg|g|ml|mmol|units|u)\s?\/\s?kg((?:\s?\/\s?(?:day|dose|hr|min|wk|h))?)(?![\w])/gi;
const MAX=/^\s*\(\s*(max|adult)\s*(\d+(?:\.\d+)?)(?:\s?-\s?(\d+(?:\.\d+)?))?\s?(mcg|mg|g|ml|mmol|units|u)\b/i;
// returns [{start,end,text,lo,hi,unit,per,capped,capBy}]
function findDoses(t,w){
  const out=[];DOSE.lastIndex=0;let m;
  while((m=DOSE.exec(t))){
    const unit=m[3].toLowerCase(),per=m[4].replace(/\s/g,'');
    let lo=+m[1]*w,hi=m[2]?+m[2]*w:null,capped=false,capBy=null,u=unit;
    const mx=t.slice(DOSE.lastIndex).match(MAX);
    if(mx&&!per){
      const mu=mx[4].toLowerCase(),top=+(mx[3]||mx[2]);
      let cap=null;
      if(mu===unit)cap=top;else if(MASS[mu]&&MASS[unit])cap=top*MASS[mu]/MASS[unit];
      if(cap!==null){
        if(lo>cap){lo=cap;capped=true}
        if(hi!==null&&hi>cap){hi=cap;capped=true}
        if(hi!==null&&hi<=lo)hi=null;
        capBy=mx[1].toLowerCase();
      }
    }
    if(u==='mcg'&&lo>=1000){lo/=1000;if(hi!==null)hi/=1000;u='mg'}
    const perOut=per.replace('/kg','');
    out.push({start:m.index,end:m.index+m[0].length,lo,hi,unit:u,per:perOut,capped,capBy,
      text:fmt(lo)+(hi!==null?'–'+fmt(hi):'')+' '+u+perOut});
  }
  return out;
}
// age (years) -> weight estimate by interpolating the front-cover table of the book
const AGEWT=[[0,3.5],[0.25,6],[0.5,7.5],[1,10],[3,14],[7,22],[10,30],[12,38],[14,50],[18,60]];
function estWeight(y){
  if(!(y>=0))return null;
  if(y>=18)return 60;
  for(let i=1;i<AGEWT.length;i++){const[a,wa]=AGEWT[i-1],[b,wb]=AGEWT[i];if(y<=b)return wa+(wb-wa)*(y-a)/(b-a)}
}
if(typeof module!=='undefined')module.exports={findDoses,normUnits,estWeight,fmt};
// dose-like tokens the clean regex could not read (e.g. "1Omg/kg", "0.Zmg/kg") -> flagged for checking
const SUS=/[\w.\-]*\s?(?:mcg|mg|g|ml|mmol|units|u)\s?\/\s?kg/gi;
function findSuspect(t,doses){
  const out=[];SUS.lastIndex=0;let m;
  while((m=SUS.exec(t))){
    const s=m.index,e=s+m[0].length;
    if(doses.some(d=>s<d.end&&e>d.start))continue;
    if(/[\dOZB]/.test(m[0].replace(/\/\s?kg$/,'')))out.push({start:s,end:e});
  }
  return out;
}
if(typeof module!=='undefined')module.exports.findSuspect=findSuspect;
