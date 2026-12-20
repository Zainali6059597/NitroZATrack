import {basename,resolve} from 'node:path'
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
let rendererChunkPlan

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
function buildRendererChunkPlan({getModuleIds,getModuleInfo}){
  const sourcePrefix=resolve(root,'src')+'/'
  const nodes=[...getModuleIds()].filter(id=>id.startsWith(sourcePrefix)&&getModuleInfo(id))
  const nodeSet=new Set(nodes),edges=new Map()
  let edgeCount=0
  for(const id of nodes){
    const info=getModuleInfo(id),deps=new Set()
    for(const dep of info?.importedIds||[])if(nodeSet.has(dep)&&dep!==id)deps.add(dep)
    edges.set(id,deps);edgeCount+=deps.size
  }
  const renderer=nodes.find(id=>id.split('?')[0].endsWith('/src/renderer.js'))
  const main=nodes.find(id=>id.split('?')[0].endsWith('/src/main.js'))
  if(!renderer||!main)throw new Error('Rollup module graph is missing STRADA renderer.js or main.js.')
  const rendererReachable=reachable(renderer,edges),mainReachable=reachable(main,edges)
  const components=stronglyConnectedComponents(nodes,edges),componentOf=new Map()
  components.forEach((component,i)=>component.forEach(id=>componentOf.set(id,i)))
  const componentEdges=components.map(()=>new Set())
  components.forEach((component,i)=>{for(const id of component)for(const dep of edges.get(id)||[]){
    const target=componentOf.get(dep);if(target!==i)componentEdges[i].add(target)
  }})
  const levelMemo=new Map()
  function level(i){
    if(levelMemo.has(i))return levelMemo.get(i)
    let value=0
    for(const dep of componentEdges[i])value=Math.max(value,level(dep)+1)
    levelMemo.set(i,value);return value
  }
  const layerById=new Map(),layerBytes=new Map(),layerModules=new Map()
  for(let i=0;i<components.length;i++){
    const selected=components[i].filter(id=>rendererReachable.has(id)&&!mainReachable.has(id)&&id!==renderer)
    if(!selected.length)continue
    const layer=Math.floor(Math.max(0,level(i)-1)/2),name='strada-renderer-layer-'+layer
    for(const id of selected){
      layerById.set(id,name);layerModules.set(name,(layerModules.get(name)||0)+1)
      const bytes=getModuleInfo(id)?.code?.length||0
      layerBytes.set(name,(layerBytes.get(name)||0)+bytes)
    }
  }
  const cyclic=components.filter(component=>component.length>1)
  console.log('STRADA Rollup source graph: '+nodes.length+' modules, '+edgeCount+' local static edges, '+components.length+' SCCs, '+cyclic.length+' cyclic SCCs.')
  console.log('STRADA renderer closure: '+rendererReachable.size+' modules; '+layerById.size+' renderer-only modules placed in '+layerModules.size+' dependency-ordered layer chunks.')
  for(const [name,count] of [...layerModules].sort((a,b)=>a[0].localeCompare(b[0])))console.log('STRADA graph chunk '+name+': '+count+' modules, '+((layerBytes.get(name)||0)/1024).toFixed(2)+' KB source.')
  for(const component of cyclic)console.log('STRADA source SCC: '+component.map(id=>basename(id.split('?')[0])).sort().join(', '))
  return layerById
}

const rendererBundleReport={
  name:'za-renderer-bundle-report',
  generateBundle(_options,bundle){
    const chunks=Object.values(bundle).filter(item=>item.type==='chunk')
    const byFile=new Map(chunks.map(chunk=>[chunk.fileName,chunk]))
    const rendererChunks=chunks.filter(chunk=>chunk.name==='renderer'||chunk.name.startsWith('strada-renderer-layer-'))
    const total=rendererChunks.reduce((sum,chunk)=>sum+chunk.code.length,0)
    console.log('ZA renderer aggregate: '+(total/1024).toFixed(2)+' KB across '+rendererChunks.length+' chunks.')
    for(const chunk of rendererChunks){
      const modules=Object.entries(chunk.modules).map(([id,info])=>({id,size:info.renderedLength||0,original:info.originalLength||0}))
      modules.sort((a,b)=>b.size-a.size)
      console.log('ZA renderer chunk '+chunk.name+': '+(chunk.code.length/1024).toFixed(2)+' KB, '+modules.length+' modules, imports ['+chunk.imports.map(x=>byFile.get(x)?.name||x).join(', ')+'].')
      for(const module of modules.slice(0,8))console.log('ZA renderer module '+chunk.name+': '+(module.size/1024).toFixed(2)+' KB rendered / '+(module.original/1024).toFixed(2)+' KB original — '+module.id)
    }
  }
}

export default defineConfig({
  root,
  base:'./',
  build:{
    outDir:resolve(process.cwd(),'dist'),
    emptyOutDir:true,
    sourcemap:false,
    plugins:[rendererBundleReport],
    rollupOptions:{
      onwarn(warning,defaultHandler){
        if(warning.code==='CIRCULAR_CHUNK')throw new Error('Renderer chunk regression: '+warning.message)
        defaultHandler(warning)
      },
      output:{
        onlyExplicitManualChunks:true,
        // Plan chunks from Rollup's resolved graph, not a source-text approximation.
        manualChunks(id,context){
          if(id.includes('/node_modules/three/'))return 'three-engine'
          if(id.includes('/node_modules/qrcode-generator/'))return 'qr-code'
          const independent=chunkByFile.get(basename(id.split('?')[0]))
          if(independent)return independent
          if(!context?.getModuleIds||!context?.getModuleInfo)return undefined
          if(!rendererChunkPlan)rendererChunkPlan=buildRendererChunkPlan(context)
          return rendererChunkPlan.get(id)
        }
      }
    }
  }
})
