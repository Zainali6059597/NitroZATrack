import {readdir,readFile,stat} from 'node:fs/promises'
import {basename,dirname,extname,resolve} from 'node:path'
import {defineConfig} from 'vite'

const root=process.env.ZA_STRADA_ROOT
if(!root)throw new Error('ZA_STRADA_ROOT must point to the pinned STRADA source tree.')

const groups={
  'strada-core-utils':['route.js','asset.js','fidelity.js','pacing.js'],
  'strada-road-hardware':['road-hardware.js'],
  'strada-sign-kits':['sign-kits.js'],
  'strada-road-bands':['road-bands.js'],
  'strada-audio-dsp':['sonic-traffic.js','sonic-road.js','sonic-weather.js','sonic-ambience.js']
}
const chunkByFile=new Map(Object.entries(groups).flatMap(([chunk,files])=>files.map(file=>[file,chunk])))

async function sourceFiles(dir){
  const out=[]
  for(const entry of await readdir(dir,{withFileTypes:true})){
    const file=resolve(dir,entry.name)
    if(entry.isDirectory())out.push(...await sourceFiles(file))
    else if(entry.isFile()&&extname(entry.name)==='.js')out.push(file)
  }
  return out
}
function staticSpecifiers(source){
  const found=[]
  const pattern=/\b(?:import|export)\s+(?:[^'";]*?\s+from\s*)?['"]([^'"]+)['"]/g
  for(const match of source.matchAll(pattern))found.push(match[1])
  return found
}
async function resolveLocalImport(from,specifier,fileSet){
  if(!specifier.startsWith('.'))return null
  const clean=specifier.split('?')[0]
  const base=resolve(dirname(from),clean)
  for(const candidate of [base,base+'.js',resolve(base,'index.js')]){
    if(fileSet.has(candidate))return candidate
  }
  return null
}
function stronglyConnectedComponents(nodes,edges){
  let next=0
  const index=new Map(),low=new Map(),stack=[],onStack=new Set(),components=[]
  function visit(node){
    index.set(node,next);low.set(node,next);next++
    stack.push(node);onStack.add(node)
    for(const dep of edges.get(node)||[]){
      if(!index.has(dep)){visit(dep);low.set(node,Math.min(low.get(node),low.get(dep)))}
      else if(onStack.has(dep))low.set(node,Math.min(low.get(node),index.get(dep)))
    }
    if(low.get(node)===index.get(node)){
      const component=[]
      let member
      do{member=stack.pop();onStack.delete(member);component.push(member)}while(member!==node)
      components.push(component)
    }
  }
  for(const node of nodes)if(!index.has(node))visit(node)
  return components
}
function reachable(start,edges){
  const seen=new Set(),todo=[start]
  while(todo.length){
    const node=todo.pop()
    if(seen.has(node))continue
    seen.add(node)
    for(const dep of edges.get(node)||[])todo.push(dep)
  }
  return seen
}

async function buildRendererChunkPlan(){
  const sourceRoot=resolve(root,'src')
  const files=await sourceFiles(sourceRoot)
  const fileSet=new Set(files)
  const edges=new Map()
  let edgeCount=0
  for(const file of files){
    const source=await readFile(file,'utf8')
    const deps=new Set()
    for(const specifier of staticSpecifiers(source)){
      const dep=await resolveLocalImport(file,specifier,fileSet)
      if(dep&&dep!==file)deps.add(dep)
    }
    edges.set(file,deps);edgeCount+=deps.size
  }
  const renderer=resolve(sourceRoot,'renderer.js')
  const main=resolve(sourceRoot,'main.js')
  if(!fileSet.has(renderer)||!fileSet.has(main))throw new Error('STRADA renderer/main roots missing from source graph.')
  const rendererReachable=reachable(renderer,edges)
  const mainReachable=reachable(main,edges)
  const components=stronglyConnectedComponents(files,edges)
  const componentOf=new Map()
  components.forEach((component,i)=>component.forEach(file=>componentOf.set(file,i)))
  const componentEdges=components.map(()=>new Set())
  components.forEach((component,i)=>{
    for(const file of component)for(const dep of edges.get(file)||[]){
      const target=componentOf.get(dep)
      if(target!==i)componentEdges[i].add(target)
    }
  })
  const levelMemo=new Map()
  function level(i){
    if(levelMemo.has(i))return levelMemo.get(i)
    let value=0
    for(const dep of componentEdges[i])value=Math.max(value,level(dep)+1)
    levelMemo.set(i,value);return value
  }
  const layerByFile=new Map(),layerBytes=new Map(),layerModules=new Map()
  for(let i=0;i<components.length;i++){
    const component=components[i]
    const selected=component.filter(file=>rendererReachable.has(file)&&!mainReachable.has(file)&&file!==renderer)
    if(!selected.length)continue
    const layer=Math.floor(Math.max(0,level(i)-1)/2)
    const name='strada-renderer-layer-'+layer
    for(const file of selected){
      layerByFile.set(file,name)
      layerModules.set(name,(layerModules.get(name)||0)+1)
      layerBytes.set(name,(layerBytes.get(name)||0)+(await stat(file)).size)
    }
  }
  const cyclic=components.filter(component=>component.length>1||(edges.get(component[0])||new Set()).has(component[0]))
  const rendererCount=rendererReachable.size
  console.log('STRADA static source graph: '+files.length+' modules, '+edgeCount+' local static edges, '+components.length+' SCCs, '+cyclic.length+' cyclic SCCs.')
  console.log('STRADA renderer closure: '+rendererCount+' modules; '+layerByFile.size+' renderer-only modules placed in '+layerModules.size+' dependency-ordered layer chunks.')
  for(const [name,count] of [...layerModules].sort((a,b)=>a[0].localeCompare(b[0])))console.log('STRADA graph chunk '+name+': '+count+' modules, '+(layerBytes.get(name)/1024).toFixed(2)+' KB source.')
  for(const component of cyclic)console.log('STRADA source SCC: '+component.map(file=>basename(file)).sort().join(', '))
  return layerByFile
}

export default defineConfig(async()=>{
  const layerByFile=await buildRendererChunkPlan()
  return {
    root,
    base:'./',
    build:{
      outDir:resolve(process.cwd(),'dist'),
      emptyOutDir:true,
      sourcemap:false,
      rollupOptions:{
        output:{
          // SCCs are collapsed first; monotone dependency layers keep chunk edges acyclic.
          manualChunks(id){
            const clean=resolve(id.split('?')[0])
            if(id.includes('/node_modules/three/'))return 'three-engine'
            if(id.includes('/node_modules/qrcode-generator/'))return 'qr-code'
            const file=basename(clean)
            const independent=chunkByFile.get(file)
            if(independent)return independent
            return layerByFile.get(clean)
          }
        }
      }
    }
  }
})
