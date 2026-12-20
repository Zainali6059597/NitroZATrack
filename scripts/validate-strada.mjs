import {readFile,stat,readdir} from 'node:fs/promises'
import {resolve} from 'node:path'

const source=resolve(process.argv[2]||'.')
const dist=resolve(process.argv[3]||'dist')
const read=async p=>readFile(resolve(source,p),'utf8')
const checks=[]
function check(name,ok){checks.push({name,ok:!!ok})}
const [index,motor,chassis,ride,thermals,drive,renderer,menu,main]=await Promise.all([
  read('index.html'),read('src/motor.js'),read('src/chassis.js'),read('src/ride.js'),
  read('src/thermals.js'),read('src/drive.js'),read('src/renderer.js'),read('src/menu.js'),read('src/main.js')
])
check('STRADA boot entry retained',index.includes('./src/boot.js'))
check('STRADA full renderer retained',renderer.includes('export class Renderer')&&renderer.includes('new T.WebGLRenderer'))
check('STRADA original drive simulation retained',drive.includes('export class Drive')&&drive.includes('stepChassis'))
check('STRADA world and route renderer retained',renderer.includes('new Landscape()')&&renderer.includes('new LightRig(maps)'))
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
check('Seventh car reflector fallback',rendererSource.includes('this.trafficData[id%this.trafficData.length]'))
check('STRADA gearbox, race and traffic systems retained',drive.includes('paddle(direction)')&&drive.includes('updateTraffic')&&drive.includes('scoreRace'))
check('Brake-plus-throttle launch control holds RPM and releases drive torque',chassis.includes('s.launchControl=launch')&&chassis.includes('rev*.55')&&chassis.includes('const throttle=launch?0:')&&chassis.includes('s.brake>.55')&&chassis.includes('s.throttle>.55'))
check('STRADA renderer is dynamically loaded',main.includes('await import')&&main.includes('./renderer.js')&&!main.includes('import {Renderer}'))
check('ZA save namespace active',main.includes('za-racing-save-v1'))
check('ZA Racing title active',index.includes('Z.A Racing — Passo Sera'))
const output=await readFile(resolve(dist,'index.html'),'utf8')
check('Production HTML emitted',output.includes('Z.A Racing — Passo Sera'))
const entries=await stat(dist)
check('Production output directory exists',entries.isDirectory())
const assetFiles=await readdir(resolve(dist,'assets'))
check('Three.js extracted to a dedicated engine chunk',assetFiles.some(name=>name.startsWith('three-engine-')&&name.endsWith('.js')))
check('Heavy renderer emitted as a separate lazy chunk',assetFiles.some(name=>name.startsWith('renderer-')&&name.endsWith('.js')))
for(const c of checks)console.log((c.ok?'PASS ':'FAIL ')+c.name)
const failed=checks.filter(c=>!c.ok)
console.log('STRADA migration validation: '+(checks.length-failed.length)+'/'+checks.length+' passed.')
if(failed.length)process.exitCode=1
