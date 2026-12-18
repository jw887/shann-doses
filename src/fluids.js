// Fluid calculations. Sources:
//  MOH = Paediatric Protocols for Malaysian Hospitals, 5th ed (Malaysian Paediatric Association / MOH, Oct 2025).
//        Ch 9 Paediatric Fluid & Electrolyte Guidelines (book pp 60–65), Ch 10 Acute Gastroenteritis (pp 72–76),
//        Neonatal sepsis — Nutrition, fluid & electrolytes (p 99), Neonatal hypoglycaemia (p 113).
//  Shann = Drug Doses 17th ed (2017), "Intravenous fluid requirements" and "Fluid and electrolyte formulae" (PDF p 118, book p 114).

// Holliday–Segar (MOH Ch 9): 100 ml/kg first 10 kg, 50 ml/kg next 10 kg, 20 ml/kg above 20 kg, per 24 h.
function hollidaySegar(w){
  if(!(w>0))return null;
  const a=Math.min(w,10),b=Math.min(Math.max(w-10,0),10),c=Math.max(w-20,0);
  return a*100+b*50+c*20;
}
// Shann table, ml/hr by weight (read from page image)
const SHANN_WT=[3,5,7,10,15,20,25,30,40,50,60,70];
const SHANN_ROWS={
  active:[12,20,30,40,50,60,65,70,80,90,95,100],
  sick:[6,10,14,20,25,30,35,40,45,55,60,70],
  intubated:[5,7,10,14,17,21,25,28,32,40,45,50],
};
function shannRate(w,row){
  const y=SHANN_ROWS[row],x=SHANN_WT;
  if(!(w>0))return null;
  if(w<x[0]||w>x[x.length-1])return {out:true};
  for(let i=0;i<x.length;i++){
    if(Math.abs(w-x[i])<1e-9)return {v:y[i],exact:true};
    if(w<x[i]){const t=(w-x[i-1])/(x[i]-x[i-1]);return {v:y[i-1]+t*(y[i]-y[i-1]),exact:false,between:[x[i-1],x[i]]}}
  }
}
// Shann neonatal "active neonates": 2 ml/kg/hr day 1, 3 day 2, 4 day 3 to 12 months
function shannNeoRate(dayOfLife){return dayOfLife<=1?2:dayOfLife===2?3:4}
// Shann fluid choice
function shannFluid(ageD,w){
  if(ageD!=null&&ageD<28)return '10% dextrose in 0.45% NaCl with 20 mmol/L KCl';
  if(w!=null&&w<10)return '10% dextrose in 0.9% NaCl with 20 mmol/L KCl';
  if(w!=null)return '5% dextrose in 0.9% NaCl with 20 mmol/L KCl';
  return null;
}
// MOH neonatal empiric total fluid (ml/kg/day) by day of life (day 1 = 0–24 h)
const MOH_NEO={term:[60,90,120,150],preterm:[60,80,100,120,140]};
function mohNeo(day,type){const t=MOH_NEO[type];return t[Math.min(Math.max(day,1),t.length)-1]}
// Deficit: % dehydration × body weight (g) = ml  (MOH Ch 9 & 10)
function deficit(w,pct){return w>0&&pct>0?Math.round(pct*w*10):null}
// Shann formulae
function waterDeficit(w,na){return w>0&&na>140?600*w*(1-140/na):null}           // ml
function sodiumDeficitMl(w,na,pctSaline){return w>0&&na<140?w*4*(140-na)/pctSaline:null} // ml of saline
function r(x){return x>=100?Math.round(x):x>=10?Math.round(x*10)/10:Math.round(x*100)/100}
if(typeof module!=='undefined')module.exports={hollidaySegar,shannRate,shannNeoRate,shannFluid,mohNeo,MOH_NEO,deficit,waterDeficit,sodiumDeficitMl,SHANN_WT,SHANN_ROWS,r};
