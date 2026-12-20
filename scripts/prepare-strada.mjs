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
  const matches=source.match(pattern)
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
await edit('src/motor.js',s=>{
  s=once(s,/const res=await binary\('\.\/models\/'\+id\+\(lite\?'-lite':''\)\+'\.car'\)/,
    "const modelId=lite?id:([0,1,2,0,4,1,5][id]??id)\n  const res=await binary('./models/'+modelId+(lite?'-lite':'')+'.car')",'vehicle asset selection')
  s=once(s,/const label=localVehicles\[id-3\]\?\?lineup\[id\]\?\.name/,
    "const label=lite&&id>=3?localVehicles[id-3]:lineup[id]?.name??localVehicles[id-3]",'vehicle labels')
  s=once(s,/return prepareCalipers\(\{id:id%3,variant,label,lite,offset,radius,frontRadius,rear,front,tail,body:group\(\),wheel:group\(\)\}\)/,
    "return prepareCalipers({id:id%3,variant,label,lite,offset,radius,frontRadius,rear,front,tail,body:group(),wheel:group()})",'model profile mapping')
  return s
},'vehicle body mapping')
await edit('src/renderer.js',s=>once(s,/new Motor\(this\.trafficData\[id\],/,'new Motor(this.trafficData[id%this.trafficData.length],','seven-car reflector fallback'),'seven-car reflector fallback')
await edit('src/chassis.js',s=>{
  const addition=`,
  {wb:2.46,radius:.352,front:.421,height:.465,inertia:1.50,drive:.34,nose:2.20,tail:2.20,redline:9000,gears:[70,110,154,198,240,281,320],corner:12.1,aero:.00017,delivery:.085,spring:1.02,brakes:.62,lock:.47,boost:1.02},
  {wb:2.95,radius:.390,front:.49,height:.68,inertia:2.10,drive:.50,nose:2.34,tail:2.48,redline:5700,gears:[42,68,98,132,169,205,230],corner:8.8,aero:.00005,delivery:.16,spring:.80,brakes:.68,lock:.55,boost:1.20},
  {wb:2.70,radius:.364,front:.438,height:.45,inertia:1.72,drive:.20,nose:2.30,tail:2.36,redline:7200,gears:[75,118,163,209,255,298,335],corner:11.4,aero:.00016,delivery:.08,spring:1.08,brakes:.62,lock:.46,boost:1.04},
  {wb:2.95,radius:.390,front:.51,height:.68,inertia:2.15,drive:.50,nose:2.34,tail:2.48,redline:5700,gears:[42,68,98,132,169,205,230],corner:8.7,aero:.00005,delivery:.16,spring:.80,brakes:.68,lock:.55,boost:1.20}`
  return appendToArray(s,'export const setup=[',addition)
},'seven chassis profiles')
await edit('src/chassis.js',s=>once(s,/\[\.151,\.092,\.243\]\[s\.carId\]/,'[.151,.092,.243][s.carId%3]','shift timing index'),'shift timing index')
await edit('src/chassis.js',s=>{
  s=once(s,/const clutch=max\\(idle,idle\\+throttle\\*\\(2230\\+hand\\*2290\\)-speed\\*119\\)/,
    `const launch=!s.wrecked&&speed<1.5&&s.throttle>.55&&s.brake>.55
  s.launchControl=launch
  const clutch=launch?max(idle,rev*.52):max(idle,idle+throttle*(2230+hand*2290)-speed*119)`,'brake-torque launch control')
  s.launchControl=launch
  const clutch=launch?max(idle,rev*.52):max(idle,idle+throttle*(2230+hand*2290)-speed*119)`,'brake-torque launch control')
  return s
},'launch control')
await edit('src/ride.js',s=>{
  s=once(s,/const skimStart=\[33,30\.5,34\]/,'const skimStart=[33,30.5,34,33,39,32,40]','tyre aquaplaning thresholds')
  const addition=`,
  [.842,-1.202,1.338], [.823,-1.177,1.313], [.885,-1.317,1.453], [.823,-1.177,1.313]`
  return appendToArray(s,'const patches=[',addition)
},'seven suspension and tyre geometry profiles')
await edit('src/thermals.js',s=>{
  const addition=`,
  {front:4650,rear:4070,skin:.148,link:237,duct:1,area:.082,soft:433,hot:698,loss:.49},
  {front:3220,rear:2900,skin:.132,link:172,duct:.81,area:.061,soft:395,hot:623,loss:.533},
  {front:5090,rear:4550,skin:.167,link:316,duct:1.26,area:.091,soft:527,hot:799,loss:.43},
  {front:3220,rear:2900,skin:.132,link:172,duct:.81,area:.061,soft:395,hot:623,loss:.533}`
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
console.log('STRADA adaptation applied: seven garage profiles, expanded chassis/tyre/brake data, ZA branding and save namespace.')
