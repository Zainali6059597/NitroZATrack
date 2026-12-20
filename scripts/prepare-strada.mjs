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
  const end=source.indexOf('\n]\n',start)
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
await edit('src/motor.js',s=>once(s,/export const lineup = \[[\s\S]*?\n\]/,cars,'seven-car garage'),'seven-car garage')
await edit('src/motor.js',s=>{
  s=once(s,/const res=await binary\('\.\/models\/'\+id\+\(lite\?' -lite':' '\)\+'\.car'\)/,m=>m,'noop')
  return s
},'noop')
