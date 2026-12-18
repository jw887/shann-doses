const F=require('../src/fluids.js');let fail=0;const ok=(c,m)=>{if(!c){fail++;console.log('FAIL',m)}};
// MOH worked examples
ok(F.hollidaySegar(29)===1680,'HS 29kg = 1680 (MOH example)');ok(Math.round(1680/24)===70,'70 ml/hr');
ok(F.hollidaySegar(10)===1000,'HS 10');ok(F.hollidaySegar(12)===1100,'HS 12 = 1100 (Plan C example)');ok(F.hollidaySegar(3.5)===350,'HS 3.5');
ok(F.deficit(10,5)===500,'deficit 10kg 5% = 500 (MOH example)');ok(F.deficit(12,10)===1200,'deficit 12kg 10% = 1200 (Plan C example)');
// Shann table exact and interpolated
ok(F.shannRate(10,'active').v===40&&F.shannRate(10,'active').exact,'shann 10 active');
ok(F.shannRate(12,'active').v===44,'shann 12 interp '+F.shannRate(12,'active').v);
ok(F.shannRate(70,'intubated').v===50,'shann 70 intub');ok(F.shannRate(2,'active').out,'out of range');
// neonates
ok(F.mohNeo(1,'term')===60&&F.mohNeo(3,'term')===120&&F.mohNeo(9,'term')===150,'moh term');
ok(F.mohNeo(2,'preterm')===80&&F.mohNeo(5,'preterm')===140&&F.mohNeo(8,'preterm')===140,'moh preterm');
ok(F.shannNeoRate(1)===2&&F.shannNeoRate(2)===3&&F.shannNeoRate(5)===4,'shann neo');
// formulae
ok(Math.round(F.waterDeficit(10,160))===750,'water deficit 10kg Na160 = 600*10*(1-140/160)=750');
ok(Math.round(F.sodiumDeficitMl(10,120,0.9))===889,'Na deficit 0.9% = 10*4*20/0.9 = 889');
ok(F.shannFluid(10,3)==='10% dextrose in 0.45% NaCl with 20 mmol/L KCl'&&F.shannFluid(100,8).startsWith('10% dextrose in 0.9%')&&F.shannFluid(800,15).startsWith('5%'),'fluid choice');
console.log(fail?fail+' FAILED':'FLUIDS ALL PASS');process.exit(fail?1:0);
