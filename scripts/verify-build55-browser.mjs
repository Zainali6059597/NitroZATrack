import { chromium } from 'playwright';
import fs from 'node:fs/promises';

const base = process.env.BASE_URL || 'http://127.0.0.1:4173';
const browser = await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-webgl','--ignore-gpu-blocklist','--disable-dev-shm-usage']});
const results = {base,environment:'GitHub-hosted Chromium with SwiftShader (software WebGL; not a physical-device GPU test)',diagnostics:null,garage:null,consoleErrors:[],pageErrors:[]};
try {
  const page = await browser.newPage({viewport:{width:1440,height:900},deviceScaleFactor:1});
  page.on('console',m=>{if(m.type()==='error')results.consoleErrors.push(m.text())});
  page.on('pageerror',e=>results.pageErrors.push(String(e)));
  await page.goto(base+'/webgl-diagnostics.html',{waitUntil:'networkidle',timeout:60000});
  await page.waitForFunction(()=>window.__ZA_WEBGL_DIAGNOSTIC__?.completed===true,{timeout:20000});
  results.diagnostics=await page.evaluate(()=>window.__ZA_WEBGL_DIAGNOSTIC__);
  await page.screenshot({path:'artifacts/build55-webgl-diagnostics.png',fullPage:true});
  await page.goto(base+'/za-drive.html',{waitUntil:'domcontentloaded',timeout:60000});
  await page.waitForTimeout(12000);
  results.garage=await page.evaluate(()=>{
    const model=window.__ZA_MODEL_PREVIEW_DIAGNOSTICS__||null;
    const render=window.__ZA_RENDER_DIAGNOSTICS__||null;
    const probe=window.__ZA_WEBGL_PROBE__||null;
    const body=document.body.innerText.slice(0,12000);
    return {title:document.title,model,render,probe,diagnosticPanel:document.querySelector('#za-render-diagnostics')?.textContent||null,bodyExcerpt:body};
  });
  await page.screenshot({path:'artifacts/build55-garage-preview.png',fullPage:false});
  await fs.writeFile('artifacts/build55-browser-results.json',JSON.stringify(results,null,2));
  const d=results.diagnostics;
  if(!d?.overall)throw new Error('WebGL diagnostics did not PASS: '+JSON.stringify(d));
  if(results.pageErrors.length)throw new Error('Browser page errors: '+results.pageErrors.join('; '));
  console.log('Build55 browser diagnostics PASS in SwiftShader; garage snapshot captured. See artifact for car/model status.');
} finally { await browser.close(); }
