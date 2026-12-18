# Rebuilds lookup/index.html (the book search) from src/ (parser and dose maths are kept separate so they can be tested in Node).
import re
t=open('src/app.tpl.html').read()
p=open('src/parse.js').read().replace("if(typeof module!=='undefined')module.exports={parse,buildLines};","")
c=re.sub(r"if\(typeof module!=='undefined'\)module\.exports.*\n","",open('src/calc.js').read())
open('lookup/index.html','w').write(t.replace('//@PARSE',p).replace('//@CALC',c))
