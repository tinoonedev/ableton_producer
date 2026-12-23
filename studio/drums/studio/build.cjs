const fs=require('node:fs');
const read=f=>fs.readFileSync('src/'+f,'utf8');
const core=fs.readFileSync('../drumforge-core.js','utf8')+'\n'+'(function(root){\n'+['engine','performance','feel','rhythm','player','expression','variation','composer','identity','live','analysis','grooves','midi','production','arranger','archive'].map(f=>read(f+'.js')).join('\n')+'\n})(globalThis);';
const app=['editor','history','rhythm-ui','import-ui','feel-ui','player-ui','expression-ui','composer-ui','identity-ui','mobile','live-ui','production-ui','library','grooves-ui'].map(f=>read(f+'.js')).join('\n');
fs.writeFileSync('Drumforge-2.0.0.html',read('layout.html').replace('</style>',read('mobile.css')+read('production.css')+'</style>').replace('<main>',read('mobile.html')+'<main>')+'<script>'+core+'</script>\n<script>'+app+'</script></body></html>\n');
