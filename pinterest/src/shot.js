const {chromium}=require('playwright');const fs=require('fs');const out=process.argv[2];
(async()=>{const b=await chromium.launch();const pg=await b.newPage({viewport:{width:1000,height:1500}});
for(const n of JSON.parse(fs.readFileSync(out+'/names.json'))){await pg.goto('file://'+out+'/html/'+n+'.html');await pg.waitForTimeout(80);await pg.screenshot({path:out+'/'+n+'.png'});}
await b.close();})();
