import {readFile,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'

const root=resolve(process.argv[2]||'.')
const path=p=>resolve(root,p)
async function edit(file,fn,label){
  const p=path(file),before=await readFile(p,'utf8'),after=fn(before)
  if(after===before)throw new Error('STRADA patch did not change '+label)
  await writeFile(p,after)
}
function once(source,pattern,replacement,label){
  const matches=typeof pattern==='string'?(source.includes(pattern)?[pattern]:null):source.match(pattern)
  if(!matches||matches.length!==1)throw new Error('Expected one STRADA anchor for '+label+', found '+(matches?.length||0))
  return source.replace(pattern,replacement)
}
function appendToArray(source,exportName,addition){
  const start=source.indexOf(exportName)
  if(start<0)throw new Error('Missing '+exportName)
  let end=source.indexOf('\n]\n',start)
  if(end<0)end=source.indexOf('\n].map',start)
  if(end<0)throw new Error('Could not find end of '+exportName)
  return source.slice(0,end)+'\n'+addition+source.slice(end)
}

const cars=`export const lineup = [
  {name:'Porsche 911 Carrera S', year:'2025', type:'Twin-turbo flat-six', power:388, weight:1515, speed:308, grip:1.08, edge:.994, tint:0},
  {name:'Lamborghini Revuelto', year:'2025', type:'Naturally aspirated V12 + hybrid', power:1001, weight:1772, speed:350, grip:1.19, edge:1.04, tint:1},
  {name:'McLaren 720S', year:'2024', type:'Twin-turbo V8', power:710, weight:1419, speed:341, grip:1.16, edge:1.02, tint:2},
  {name:'Porsche 911 GT3 RS', year:'2025', type:'Naturally aspirated flat-six', power:518, weight:1450, speed:296, grip:1.22, edge:1.09, tint:3},
  {name:'Land Rover Defender', year:'2025', type:'Turbocharged inline-six', power:395, weight:2450, speed:209, grip:.91, edge:.88, tint:4},
  {name:'Mercedes-AMG GT', year:'2025', type:'Twin-turbo V8', power:577, weight:1690, speed:315, grip:1.10, edge:1.01, tint:5},
  {name:'Mercedes-Benz G-Wagon', year:'2025', type:'Twin-turbo V8', power:577, weight:2485, speed:220, grip:.90, edge:.86, tint:6},
]`
await edit('src/motor.js',s=>once(s,/export const lineup = \[[\s\S]*?\n\]/,cars,'seven-car lineup'),'seven-car lineup')
const utilityBodyHelper = `
function boxyUtilityBody(){
  const parts=[]
  const add=(w,h,d,x,y,z,finish=0)=>{
    const g=new T.BoxGeometry(w,h,d)
    g.translate(x,y,z)
    const count=g.getAttribute('position').count
    const tag=new Float32Array(count*2)
    for(let i=0;i<count;i++){tag[i*2]=finish;tag[i*2+1]=1}
    g.setAttribute('finish',new T.BufferAttribute(tag,2))
    parts.push(g)
  }
  add(1.78,.56,4.18,0,.70,0,0)
  add(1.76,.38,1.28,0,1.14,-1.35,0)
  add(1.70,.82,2.02,0,1.30,.66,0)
  add(1.72,.12,2.12,0,1.77,.66,2)
  add(.035,.39,1.68,-.866,1.39,.66,1)
  add(.035,.39,1.68,.866,1.39,.66,1)
  add(1.62,.39,.035,0,1.39,-.365,1)
  add(1.62,.39,.035,0,1.39,1.685,1)
  add(1.88,.20,.20,0,.48,-2.15,4)
  add(1.88,.20,.20,0,.48,2.15,4)
  add(.10,.14,.07,0,.98,-2.08,2)
  add(.22,.17,.07,-.61,.99,-2.08,10)
  add(.22,.17,.07,.61,.99,-2.08,10)
  add(.09,.12,3.65,-.92,.51,0,2)
  add(.09,.12,3.65,.92,.51,0,2)
  // Glazed upright cabin, squared windows and utility roof details.
  add(1.48,.34,.045,0,1.39,-.392,10)
  add(1.48,.34,.045,0,1.39,1.712,10)
  add(.045,.33,1.35,-.887,1.39,.66,10)
  add(.045,.33,1.35,.887,1.39,.66,10)
  // Flat bonnet ribs, wheel-arch cladding and door protection.
  add(.16,.075,1.06,-.57,1.355,-1.34,2)
  add(.16,.075,1.06,.57,1.355,-1.34,2)
  add(.18,.16,.72,-.91,.82,-1.38,2)
  add(.18,.16,.72,.91,.82,-1.38,2)
  add(.18,.16,.72,-.91,.82,1.35,2)
  add(.18,.16,.72,.91,.82,1.35,2)
  add(.12,.22,.24,-.99,1.36,-.72,4)
  add(.12,.22,.24,.99,1.36,-.72,4)
  add(1.55,.09,.12,0,1.88,.66,4)
  add(.12,.11,2.02,-.78,1.91,.66,4)
  add(.12,.11,2.02,.78,1.91,.66,4)
  const addCylinder=(radius,height,x,y,z,finish)=>{
    const g=new T.CylinderGeometry(radius,radius,height,20,1,false)
    g.rotateX(Math.PI/2)
    g.translate(x,y,z)
    const tag=new Float32Array(g.getAttribute('position').count*2)
    for(let i=0;i<tag.length/2;i++){tag[i*2]=finish;tag[i*2+1]=1}
    g.setAttribute('finish',new T.BufferAttribute(tag,2))
    parts.push(g)
  }
  // Rear-mounted spare wheel and machined centre cap.
  addCylinder(.355,.16,0,1.12,2.20,1)
  addCylinder(.105,.18,0,1.12,2.305,4)
  let vertexCount=0,indexCount=0
  for(const g of parts){vertexCount+=g.getAttribute('position').count;indexCount+=g.index.count}
  const positions=new Float32Array(vertexCount*3),normals=new Float32Array(vertexCount*3)
  const finishes=new Float32Array(vertexCount*2),indices=new Uint32Array(indexCount)
  let vo=0,io=0
  for(const g of parts){
    const pos=g.getAttribute('position').array,norm=g.getAttribute('normal').array
    const finish=g.getAttribute('finish').array
    positions.set(pos,vo*3);normals.set(norm,vo*3);finishes.set(finish,vo*2)
    for(const index of g.index.array)indices[io++]=index+vo
    vo+=g.getAttribute('position').count
    g.dispose()
  }
  const body=new T.BufferGeometry()
  body.setAttribute('position',new T.BufferAttribute(positions,3))
  body.setAttribute('normal',new T.BufferAttribute(normals,3))
  body.setAttribute('finish',new T.BufferAttribute(finishes,2))
  body.setIndex(new T.BufferAttribute(indices,1))
  body.computeBoundingSphere()
  return body
}
`
await edit('src/motor.js',s=>once(s,'export async function vehicleData(id,lite=false){',utilityBodyHelper+'\nexport async function vehicleData(id,lite=false){','custom utility body helper'),'custom utility body helper')
await edit('src/motor.js',s=>{
  s=once(s,/const res=await binary\('\.\/models\/'\+id\+\(lite\?'-lite':''\)\+'\.car'\)/,
    `const modelId=[0,1,2,3,4,5,5][id]??0
  let res=await binary('./models/'+modelId+(lite?'-lite':'')+'.car')
  if(!res.ok&&!lite&&modelId>=3)res=await binary('./models/'+modelId+'-lite.car')`,'six STRADA bodies plus distinct seventh utility body')
  s=once(s,/const label=localVehicles\[id-3\]\?\?lineup\[id\]\?\.name/,"const label=lineup[id]?.name??localVehicles[id-3]",'player vehicle labels')
  s=once(s,/return prepareCalipers\(\{id:id%3,variant,label,lite,offset,radius,frontRadius,rear,front,tail,body:group\(\),wheel:group\(\)\}\)/,
    'const sourceBody=group(),wheel=group()\n  const body=id===6?boxyUtilityBody():sourceBody\n  return prepareCalipers({id:id%3,variant,label,lite,offset,radius,frontRadius,rear,front,tail,body,wheel})','seventh utility body selection')
  return s
},'vehicle body mapping')
await edit('src/main.js',s=>{
  s=once(s,"import {Renderer} from './renderer.js'\n",'','defer renderer module')
  s=once(s,"import {Menu} from './menu.js'\n",'','defer menu module')
  return once(s,"import {Duo} from './duo.js'\n",'','defer private-drive module')
},'defer renderer and UI modules')
await edit('src/main.js',s=>{
  s=once(s,'    this.menu=new Menu(this)\n','', 'defer menu construction')
  s=once(s,'    this.duo=new Duo(this,staging)\n','', 'defer private-drive construction')
  s=once(s,'if(!this.menu.page)this.hud.toast','if(!this.menu?.page)this.hud.toast','guard menu during lazy startup')
  return once(s,"    const report=loaderProgress(loader,document.getElementById('loadMessage'),!!window.__stradaFiles)\n",
    "    const [{Renderer},{Menu},{Duo}]=await Promise.all([\n      import('./renderer.js'),import('./menu.js'),import('./duo.js')\n    ])\n    this.menu=new Menu(this)\n    this.duo=new Duo(this,staging)\n    const report=loaderProgress(loader,document.getElementById('loadMessage'),!!window.__stradaFiles)\n",
    'lazy renderer and interface modules')
},'lazy renderer, menu and private-drive modules')
await edit('src/renderer.js',s=>once(s,/new Motor\(this\.trafficData\[id\],/,'new Motor(this.trafficData[id%this.trafficData.length],','seven-car reflector fallback'),'seven-car reflector fallback')
await edit('src/chassis.js',s=>{
  const addition=[
    ',',
    '  {wb:2.46,radius:.352,front:.421,height:.465,inertia:1.50,drive:.34,nose:2.20,tail:2.20,redline:9000,gears:[70,110,154,198,240,281,320],corner:12.1,aero:.00017,delivery:.085,spring:1.02,brakes:.62,lock:.47,boost:1.02},',
    '  {wb:2.95,radius:.390,front:.49,height:.68,inertia:2.10,drive:.50,nose:2.34,tail:2.48,redline:5700,gears:[42,68,98,132,169,205,230],corner:8.8,aero:.00005,delivery:.16,spring:.80,brakes:.68,lock:.55,boost:1.20},',
    '  {wb:2.70,radius:.364,front:.438,height:.45,inertia:1.72,drive:.20,nose:2.30,tail:2.36,redline:7200,gears:[75,118,163,209,255,298,335],corner:11.4,aero:.00016,delivery:.08,spring:1.08,brakes:.62,lock:.46,boost:1.04},',
    '  {wb:2.95,radius:.390,front:.51,height:.68,inertia:2.15,drive:.50,nose:2.34,tail:2.48,redline:5700,gears:[42,68,98,132,169,205,230],corner:8.7,aero:.00005,delivery:.16,spring:.80,brakes:.68,lock:.55,boost:1.20}'
  ].join('\n')
  return appendToArray(s,'export const setup=[',addition)
},'seven chassis profiles')
await edit('src/chassis.js',s=>once(s,/\[\.151,\.092,\.243\]\[s\.carId\]/,'[.151,.092,.243][s.carId%3]','shift timing index'),'shift timing index')
await edit('src/chassis.js',s=>{
  s=once(s,'function powertrain(s,cfg,dt){',
    `export function launchControlActive(s,back,speed){
  return !s.wrecked&&!back&&speed<1.5&&s.throttle>.55&&s.brake>.55
}

// Brake-hold launch logic is pure and separately validated.
function powertrain(s,cfg,dt){`,'launch-control predicate')
  s=once(s,'const throttle=back?(s.reverseHold>.39?s.brake:0):s.throttle',
    `const launch=launchControlActive(s,back,speed)
  s.launchControl=launch
  const throttle=launch?0:back?(s.reverseHold>.39?s.brake:0):s.throttle`,'brake-hold launch torque')
  s=once(s,'const clutch=max(idle,idle+throttle*(2230+hand*2290)-speed*119)',
    `const clutch=launch?max(idle,rev*.55):max(idle,idle+throttle*(2230+hand*2290)-speed*119)`,'launch rpm hold')
  s=once(s,'reverseHold:0,','reverseHold:0,launchControl:false,','launch state initialization')
  return s
},'launch control brake hold and release')
await edit('src/ride.js',s=>{
  s=once(s,/const skimStart=\[33,30\.5,34\]/,'const skimStart=[33,30.5,34,33,39,32,40]','tyre aquaplaning thresholds')
  const addition=[
    ',',
    '  [.842,-1.202,1.338], [.823,-1.177,1.313], [.885,-1.317,1.453], [.823,-1.177,1.313]'
  ].join('\n')
  return appendToArray(s,'const patches=[',addition)
},'seven suspension and tyre geometry profiles')
await edit('src/thermals.js',s=>{
  const addition=[
    ',',
    '  {front:4650,rear:4070,skin:.148,link:237,duct:1,area:.082,soft:433,hot:698,loss:.49},',
    '  {front:3220,rear:2900,skin:.132,link:172,duct:.81,area:.061,soft:395,hot:623,loss:.533},',
    '  {front:5090,rear:4550,skin:.167,link:316,duct:1.26,area:.091,soft:527,hot:799,loss:.43},',
    '  {front:3220,rear:2900,skin:.132,link:172,duct:.81,area:.061,soft:395,hot:623,loss:.533}'
  ].join('\n')
  return appendToArray(s,'export const brakeSets=[',addition)
},'seven brake thermal profiles')
await edit('src/livery.js',s=>once(s,/export const raceNumbers=\[[^\]]+\]/,"export const raceNumbers=['24','68','82','11','04','63','G63']",'seven livery numbers'),'seven livery numbers')
await edit('src/sonic-power.js',s=>once(s,/const car=this\.car=this\.cars\[id\]\|\|this\.cars\[0\]/,'const car=this.car=this.cars[id]||this.cars[id%3]||this.cars[0]','engine profile fallback'),'engine profile fallback')
await edit('src/duo.js',s=>once(s,/\(a\.state\.carId\+step\+3\)%3/,'(a.state.carId+step+lineup.length)%lineup.length','private-drive car cycle'),'private-drive car cycle')
await edit('src/main.js',s=>once(s,/const saveKey='strada-passo-sera-1'/,"const saveKey='za-racing-save-v1'",'ZA save namespace'),'ZA save namespace')
await edit('index.html',s=>{
  s=once(s,/<title>STRADA — Passo Sera<\/title>/,'<title>Z.A Racing — Passo Sera</title>','page title')
  s=once(s,/<div class="brand"><svg[\s\S]*?<\/svg><\/div>/,'<div class="brand zaBrand">Z.A <b>RACING</b></div>','brand mark')
  return s
},'ZA branding')
await edit('src/landscape.js',s=>once(s,"'./scatter-worker.js?worker&inline'","'./scatter-worker.js?worker'",'external scenery worker'),'external scenery worker bundle')
await edit('src/scatter-worker.js',s=>{
  s=once(s,/import \{roadData\} from '\.\/road\.js'\nimport \{CHUNK\} from '\.\/route\.js'\n/,'','worker road-data dependency')
  s=once(s,/  \}else\{\n    const data=roadData\(index\*CHUNK\)\n    const buffers=\[\]\n    for\(const \{packet\} of data\)for\(const value of Object\.values\(packet\)\)\{\n      if\(ArrayBuffer\.isView\(value\)\)buffers\.push\(value\.buffer\)\n    \}\n    self\.postMessage\(\{kind,index,data\},buffers\)\n  \}/,'  }','worker road-data branch')
  return s
},'vegetation and soil worker only')
await edit('src/landscape.js',s=>{
  s=once(s,/  ahead=13\\n/,`  ahead=13
  roadScheduled=new Set()
  scheduleRoad(index){
    if(this.road.has(index)||this.roadScheduled.has(index))return
    this.roadScheduled.add(index)
    const run=()=>{
      this.roadScheduled.delete(index)
      if(!this.road.has(index)&&this.contains('road',index))this.road.set(index,roadData(index*CHUNK))
    }
    if(typeof requestIdleCallback==='function')requestIdleCallback(run,{timeout:1200})
    else setTimeout(run,40)
  }
`,'idle road prewarm scheduler')
  return once(s,/      const job=this\\.next\\.shift\\(\\)\\n      if\\(this\\[job\\.kind\\]\\.has\\(job\\.index\\)\\)continue/,
    "      const job=this.next.shift()\\n      if(this[job.kind].has(job.index))continue\\n      if(job.kind==='road'){this.scheduleRoad(job.index);continue}",
    'schedule road jobs during idle time')
},'idle-scheduled road prewarm with demand fallback')
console.log('STRADA adaptation applied: seven garage profiles, expanded chassis/tyre/brake data, ZA branding, save namespace and a focused vegetation/soil worker.')
