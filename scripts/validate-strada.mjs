import {readFile,stat,readdir} from 'node:fs/promises'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'

const source=resolve(process.argv[2]||'.')
const dist=resolve(process.argv[3]||'dist')
const read=async p=>readFile(resolve(source,p),'utf8')
const checks=[]
function check(name,ok){checks.push({name,ok:!!ok})}
const [index,motor,chassis,ride,thermals,drive,renderer,menu,main,traffic,weather,light,audio,engine]=await Promise.all([
  read('index.html'),read('src/motor.js'),read('src/chassis.js'),read('src/ride.js'),
  read('src/thermals.js'),read('src/drive.js'),read('src/renderer.js'),read('src/menu.js'),read('src/main.js'),
  read('src/traffic.js'),read('src/weather.js'),read('src/light.js'),read('src/audio.js'),read('src/engine.js')
])
check('STRADA boot entry retained',index.includes('./src/boot.js'))
check('STRADA full renderer retained',renderer.includes('export class Renderer')&&renderer.includes('new T.WebGLRenderer'))
check('STRADA original drive simulation retained',drive.includes('export class Drive')&&drive.includes('stepChassis'))
check('STRADA world and route renderer retained',renderer.includes('new Landscape()')&&renderer.includes('new LightRig(maps)'))
check('Meridian-style live traffic remains connected to the drive simulation',drive.includes("from './traffic.js'")&&drive.includes('updateTraffic(this,dt)')&&traffic.includes('export function updateTraffic(s,dt)'))
check('Dynamic rain rendering remains connected to the world renderer',renderer.includes("import {Rainfall} from './weather.js'")&&renderer.includes('new Rainfall(this.scene,this.u)')&&weather.includes('export class Rainfall'))
check('Weather-responsive lighting remains active',light.includes("import {climate} from './climate.js'")&&light.includes('climate(this.local,this.weather,d)')&&light.includes('this.weather=0'))
check('Synthesized engine, traffic and rain audio remain wired',main.includes('new AudioDirector(this.prefs)')&&audio.includes(`from './engine.js'` )&&engine.includes(`from './sonic-weather.js'`)&&engine.includes(`from './sonic-traffic.js'`))
check('Seven named ZA garage cars',[
  'Porsche 911 Carrera S','Lamborghini Revuelto','McLaren 720S','Porsche 911 GT3 RS',
  'Land Rover Defender','Mercedes-AMG GT','Mercedes-Benz G-Wagon'
].every(n=>motor.includes(n)))
check('Seven chassis configurations',((chassis.match(/\{wb:/g)||[]).length)>=7)
check('Seven tyre geometry configurations',((ride.match(/\[\.\d+,\-?\d+\.\d+,\d+\.\d+\]/g)||[]).length)>=7)
check('Seven brake thermal configurations',((thermals.match(/\{front:/g)||[]).length)>=7)
const motorLoader=await read('src/motor.js')
const rendererSource=renderer
check('Seven player selections use six STRADA assets plus a separate seventh body',motorLoader.includes('[0,1,2,3,4,5,5]')&&motorLoader.includes('id===6?boxyUtilityBody():sourceBody')&&motorLoader.includes('function boxyUtilityBody()'))
const modelAssetStatus=await Promise.all([0,1,2,3,4,5].map(async id=>{
  try{await stat(resolve(source,'public/models/'+id+'-lite.car'));return true}catch{return false}
}))
check('Six separate STRADA low-poly car model files exist',modelAssetStatus.every(Boolean))
check('Seventh utility body has independent generated geometry',motorLoader.includes('function boxyUtilityBody()')&&motorLoader.includes('new T.BoxGeometry'))
check('Seventh utility body includes glazing, roof rails and rear spare wheel',motorLoader.includes('new T.CylinderGeometry')&&motorLoader.includes('addCylinder(.355,.16,0,1.12,2.20,1)')&&motorLoader.includes('add(1.48,.34,.045,0,1.39,-.392,10)'))
check('Seventh car reflector fallback',rendererSource.includes('this.trafficData[id%this.trafficData.length]'))
check('STRADA gearbox, race and traffic systems retained',drive.includes('paddle(direction)')&&drive.includes('updateTraffic')&&drive.includes('scoreRace'))
check('Brake-plus-throttle launch control holds RPM and releases drive torque',chassis.includes('s.launchControl=launch')&&chassis.includes('rev*.55')&&chassis.includes('const throttle=launch?0:')&&chassis.includes('launchControlActive(s,back,speed)'))
const chassisModule=await import(pathToFileURL(resolve(source,'src/chassis.js')).href)
const launch=chassisModule.launchControlActive
const launchCases=[
  [{wrecked:false,throttle:.8,brake:.8},false,.2,true],
  [{wrecked:false,throttle:.8,brake:.54},false,.2,false],
  [{wrecked:false,throttle:.54,brake:.8},false,.2,false],
  [{wrecked:false,throttle:.8,brake:.8},false,1.5,false],
  [{wrecked:false,throttle:.8,brake:.8},true,.2,false],
  [{wrecked:true,throttle:.8,brake:.8},false,.2,false]
]
check('Launch-control predicate passes engage, release, speed, reverse and wreck cases',typeof launch==='function'&&launchCases.every(([state,back,speed,expected])=>launch(state,back,speed)===expected))
check('STRADA renderer is dynamically loaded',main.includes("import('./renderer.js')")&&!main.includes('import {Renderer}'))
check('ZA save namespace active',main.includes('za-racing-save-v1'))
check('ZA Racing title active',index.includes('Z.A Racing — Passo Sera'))
const output=await readFile(resolve(dist,'index.html'),'utf8')
check('Production HTML emitted',output.includes('Z.A Racing — Passo Sera'))
const entries=await stat(dist)
check('Production output directory exists',entries.isDirectory())
const assetFiles=await readdir(resolve(dist,'assets'))
check('Three.js extracted to a dedicated engine chunk',assetFiles.some(name=>name.startsWith('three-engine-')&&name.endsWith('.js')))
check('Heavy renderer emitted as a separate lazy chunk',assetFiles.some(name=>name.startsWith('renderer-')&&name.endsWith('.js')))
check('Cyclic world, cockpit, effects and vehicle families are left to Rollup dependency-aware chunking',!((await readFile(resolve(process.cwd(),'scripts/strada.vite.config.mjs'),'utf8')).match(/'strada-(?:world|cockpit|effects|vehicles)'\s*:/)))
check('Independent audio DSP modules are emitted as a dedicated chunk',assetFiles.some(name=>name.startsWith('strada-audio-dsp-')&&name.endsWith('.js')))
for(const [label,file] of [['road hardware','road-hardware.js'],['sign kits','sign-kits.js'],['road bands','road-bands.js']]){
  const moduleSource=await read('src/'+file)
  check('Isolated '+label+' module has no relative imports',!moduleSource.includes("from './")&&!moduleSource.includes('from "./')&&!moduleSource.includes("from '../")&&!moduleSource.includes('from "../')&&!moduleSource.includes("import './")&&!moduleSource.includes('import "./'))
  check('Isolated '+label+' chunk is emitted',assetFiles.some(name=>name.startsWith('strada-'+(label==='road hardware'?'road-hardware':label==='sign kits'?'sign-kits':'road-bands')+'-')&&name.endsWith('.js')))
}

check('Menu and private-drive UI are dynamically loaded',main.includes("import('./menu.js')")&&main.includes("import('./duo.js')")&&!main.includes("import {Menu}")&&!main.includes("import {Duo}"))
check('Deferred menu and private-drive chunks are emitted',assetFiles.some(name=>name.startsWith('menu-')&&name.endsWith('.js'))&&assetFiles.some(name=>name.startsWith('duo-')&&name.endsWith('.js')))
check('Dependency-free shared foundations are emitted as a dedicated chunk',assetFiles.some(name=>name.startsWith('strada-core-utils-')&&name.endsWith('.js')))
const bundleStats=await Promise.all(assetFiles.filter(name=>name.endsWith('.js')).map(async name=>({name,size:(await stat(resolve(dist,'assets',name))).size})))
const entryBundle=bundleStats.find(x=>x.name.startsWith('index-'))
const rendererBundle=bundleStats.find(x=>x.name.startsWith('renderer-'))
const viteConfig=await readFile(resolve(process.cwd(),'scripts/strada.vite.config.mjs'),'utf8')
const rendererLayerChunks=bundleStats.filter(x=>x.name.startsWith('strada-renderer-layer-'))
const workerBundle=bundleStats.find(x=>x.name.startsWith('scatter-worker-'))
const rendererFamilyBundles=bundleStats.filter(x=>x.name.startsWith('renderer-')||x.name.startsWith('strada-renderer-layer-')||x.name.startsWith('scatter-worker-'))
const rendererFamilyBytes=rendererFamilyBundles.reduce((sum,item)=>sum+item.size,0)
check('Main entry is smaller than the previous 417.97 KB baseline',!!entryBundle&&entryBundle.size<417.97*1024)
check('Complete renderer source graph and SCC condensation drive chunk planning',viteConfig.includes('stronglyConnectedComponents')&&viteConfig.includes('componentEdges')&&viteConfig.includes('layerById'))
check('Manual chunk assignment is explicit and dependency ordered',viteConfig.includes('onlyExplicitManualChunks:true')&&viteConfig.includes('getModuleInfo')&&viteConfig.includes('getModuleIds'))
check('Circular chunk warnings fail the build',viteConfig.includes("warning.code==='CIRCULAR_CHUNK'")&&viteConfig.includes("throw new Error('Renderer chunk regression:"))
check('Renderer-only dependency layers are emitted as separate lazy chunks',rendererLayerChunks.length>0)
check('Scenery worker is emitted externally instead of inlining its full dependency graph',!!workerBundle&&workerBundle.size<220*1024)
check('External worker keeps the full renderer family below the previous 756.89 KB payload',rendererFamilyBytes<756.89*1024)
check('Landscape no longer embeds the worker as a data URI',!(await read('src/landscape.js')).includes('?worker&inline'))
const landscapeSource=await read('src/landscape.js')
const workerSource=await read('src/scatter-worker.js')
check('Scenery worker only bundles grove and soil generation',workerSource.includes("kind==='soil'")&&workerSource.includes("kind==='grove'")&&!workerSource.includes('roadData'))
check('Road chunk generation remains available through the existing main-thread fallback',landscapeSource.includes("kind==='road'?roadData(index*CHUNK):scatter(index)")&&landscapeSource.includes("job.kind==='road'"))
check('Lazy renderer is below the 500 KB target',!!rendererBundle&&rendererBundle.size<500*1024)
check('No emitted JavaScript chunk crosses the 500 KB warning threshold',bundleStats.every(x=>x.size<500*1024))
console.log('Renderer family aggregate: '+(rendererFamilyBytes/1024).toFixed(2)+' KB including external scenery worker.')
console.log('Worker asset match: '+(workerBundle?workerBundle.name+' '+(workerBundle.size/1024).toFixed(2)+' KB':'NOT FOUND')+'.')
console.log('Emitted JS assets: '+bundleStats.map(x=>x.name+' '+(x.size/1024).toFixed(2)+' KB').join(' | '))
console.log('STRADA bundle sizes:')
for(const item of bundleStats.sort((a,b)=>b.size-a.size))console.log('  '+item.name+': '+(item.size/1024).toFixed(2)+' KB')
for(const c of checks)console.log((c.ok?'PASS ':'FAIL ')+c.name)
const failed=checks.filter(c=>!c.ok)
console.log('STRADA migration validation: '+(checks.length-failed.length)+'/'+checks.length+' passed.')
if(failed.length)process.exitCode=1
