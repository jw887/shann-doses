const {DRUGS}=require('../src/drugs.js');const E=require('../src/engine.js');
let fail=0;const ok=(c,m)=>{if(!c){fail++;console.log('FAIL',m)}};
const get=(id,pred)=>DRUGS.find(d=>d.id===id).R.find(pred);
const show=(d,r,w,a,b)=>{const o=E.compute(r,w,a,b);return o.rows.map(x=>x.lab+': '+E.fmtAmt(x.per,r.u)+(x.day?' (day '+E.fmtAmt(x.day,r.u)+')':'')+(x.capped?' [capped '+x.why+']':'')).join(' | ')+(o.needs?' NEEDS '+o.needs:'')+(o.warn.length?' WARN '+o.warn:'')};
// 1. NAG high-dose amoxicillin 12 kg: 80-90 mg/kg/day = 960-1080; BD 480-540, TDS 320-360
let r=get('amoxicillin',x=>x.s==='N'&&/high dose/.test(x.i));let o=E.compute(r,12,3*365);
ok(Math.abs(o.rows[0].per[0]-480)<1e-6&&Math.abs(o.rows[0].per[1]-540)<1e-6,'amox BD');ok(Math.abs(o.rows[1].per[1]-360)<1e-6,'amox TDS');
// 2. caps: 40 kg → day 3200-3600 capped 3000/day → BD 1000 (also max 1g/dose) 
o=E.compute(r,40,10*365);ok(o.rows[0].per.length===1&&o.rows[0].per[0]===1000&&o.rows[0].capped,'amox cap BD '+JSON.stringify(o.rows[0]));ok(o.rows[1].per[0]===1000,'amox cap TDS '+JSON.stringify(o.rows[1]));
// 3. Shann dose basis with adult cap: amoxicillin 25 mg/kg q8h at 50 kg → 1250 capped to 1000
r=get('amoxicillin',x=>x.s==='S'&&x.i==='Usual');o=E.compute(r,50,15*365);ok(o.rows[0].per[0]===1000&&o.rows[0].why==='adult dose','amox adult');ok(o.rows[0].day[0]===3000,'amox day');
// 4. ceftriaxone meningitis 100/day in 2 → 20 kg: 1000 BD ; 50 kg: 5000/day capped 4000 → 2000 BD
r=get('ceftriaxone',x=>/Meningitis/.test(x.i));ok(E.compute(r,20).rows[0].per[0]===1000,'ctx 20');o=E.compute(r,50);ok(o.rows[0].per[0]===2000&&o.rows[0].capped,'ctx 50 '+JSON.stringify(o.rows));
// 5. units: benzylpen meningitis 10 kg 300k-400k/day in 4 → 750k-1M per dose
r=get('benzylpenicillin',x=>x.i==='Meningitis');o=E.compute(r,10);ok(o.rows[0].per[0]===750000&&o.rows[0].per[1]===1000000,'pen units');console.log(E.fmtAmt(o.rows[0].per,'units'));
// 6. paracetamol 15 mg/kg q4h → 90 mg/kg/day → warning above 60
r=get('paracetamol',x=>x.i==='Maintenance');o=E.compute(r,10,3*365);ok(o.warn.length===1&&/4-hourly/.test(o.warn[0]),'pcm warn '+o.warn);
// 7. age applicability
r=get('cefotaxime',x=>x.s==='S'&&x.i==='Usual'&&x.amax===28);ok(E.applies(r,10,3)&&!E.applies(r,40,3),'age band');
// 8. m2 needs height; with BSA
r=get('aciclovir',x=>x.t==='m2'&&x.v[0]===500);ok(E.compute(r,20,5*365,null).needs==='height','m2 needs');o=E.compute(r,20,5*365,E.bsaMosteller(20,110));ok(o.rows[0].per[0]===Math.round(500*Math.sqrt(20*110/3600)),"m2 val "+o.rows[0].per[0]);
// 9. fixed weight band oseltamivir 18 kg → 45
r=get('oseltamivir',x=>x.t==='fixed');o=E.compute(r,18,5*365);ok(o.rows.filter(x=>x.match).map(x=>x.per[0]).join()==='45','osel band '+JSON.stringify(o.rows));
o=E.compute(r,15,5*365);ok(o.rows.filter(x=>x.match).map(x=>x.per[0]).join()==='30','osel 15kg');
// 10. per-dose with md: vanco? use cefepime FN 50 q8h md 6000: 50 kg → 2500 per dose ×3=7500>6000 → 2000
r=get('cefepime',x=>/neutropenia/.test(x.i));o=E.compute(r,50);ok(o.rows[0].per[0]===2000&&o.rows[0].why==='max per day','cefepime md');
// 11. every regimen computes without throwing for a range of patients
for(const d of DRUGS)for(const x of d.R)for(const [w,a] of [[3,2],[10,365],[25,8*365],[70,16*365]]){try{const z=E.compute(x,w,a,E.bsaMosteller(w,100));if(!z.needs&&!z.rows.length)ok(false,'no rows '+d.id+' '+x.i);for(const row of z.rows)for(const p of row.per)ok(isFinite(p)&&p>=0,'bad num '+d.id)}catch(e){ok(false,d.id+' '+x.i+' '+e.message)}}
// 12. schema sanity
for(const d of DRUGS)for(const x of d.R){ok(['S','N'].includes(x.s),'src '+d.id);ok(x.p!=null,'page '+d.id+' '+x.i);ok(x.t!=='dose'||Array.isArray(x.q),'q '+d.id);ok(x.t!=='day'||Array.isArray(x.n),'n '+d.id);ok(x.t==='fixed'||Array.isArray(x.v),'v '+d.id+' '+x.i)}
console.log(DRUGS.length,'drugs,',DRUGS.reduce((a,d)=>a+d.R.length,0),'regimens');
// sample printout
for(const [id,w,a] of [['gentamicin',12,2*365],['cloxacillin',30,9*365],['metronidazole',8,200],['adrenaline',15,4*365],['cotrimoxazole',20,6*365]]){const d=DRUGS.find(x=>x.id===id);console.log('\n##',d.n,w+'kg');for(const x of d.R.filter(x=>E.applies(x,a,w)))console.log(' ',x.s,x.r,x.i,'—',E.basis(x),'=>',show(d,x,w,a))}
console.log(fail?fail+' FAILED':'ALL PASS');process.exit(fail?1:0);
