import {readFile,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'

const root=resolve(process.argv[2]||'.')
const file=async p=>resolve(root,p)
async function replace(path,pattern,value,label){
  const p=await file(path),source=await readFile(p,'utf8')
  if(!pattern.test(source))throw new Error('STRADA patch anchor missing: '+label)
  const next=source.replace(pattern,value)
  if(next===source)throw new Error('STRADA patch made no change: '+label)
  await writeFile(p,next)
}
const lineup=`export const lineup = [
  {name:'Porsche 911 Carrera S', year:'2025', type:'Twin-turbo flat-six', power:388, weight:1515, speed:308, grip:1.08, edge:.994, tint:0},
  {name:'Lamborghini Revuelto', year:'2025', type:'Naturally aspirated V12 + hybrid', power:1001, weight:1772, speed:350, grip:1.19, edge:1.04, tint:1},
  {name:'McLaren 720S', year:'2024', type:'Twin-turbo V8', power:710, weight:1419, speed:341, grip:1.16, edge:1.02, tint:2},
  {name:'Porsche 911 GT3 RS', year:'2025', type:'Naturally aspirated flat-six', power:518, weight:1450, speed:296, grip:1.22, edge:1.09, tint:3},
  {name:'Land Rover Defender', year:'2025', type:'Turbocharged inline-six', power:395, weight:2450, speed:209, grip:.91, edge:.88, tint:4},
  {name:'Mercedes-AMG GT', year:'2025', type:'Twin-turbo V8', power:577, weight:1690, speed:315, grip:1.10, edge:1.01, tint:5},
  {name:'Mercedes-Benz G-Wagon', year:'2025', type:'Twin-turbo V8', power:577, weight:2485, speed:220, grip:.90, edge:.86, tint:6},
]`
await replace('src/motor.js',/export const lineup = \[[\s\S]*?\n\]/,lineup,'seven-car lineup')
await replace('src/motor.js',/export async function vehicleData\(id,lite=false\)\{\n  const res=await binary\('\.\/models\/ '\+id\+\(lite\?' -lite':' '\)\+ '\.car'\)/,'','unused')
