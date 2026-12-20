import {resolve} from 'node:path'
import {defineConfig} from 'vite'

const root=process.env.ZA_STRADA_ROOT
if(!root)throw new Error('ZA_STRADA_ROOT must point to the pinned STRADA source tree.')

const groups={
  // Leaf modules have no relative imports; their manual chunks cannot form
  // back-edges into the renderer dependency graph.
  'strada-road-hardware':['road-hardware.js'],
  'strada-sign-kits':['sign-kits.js'],
  'strada-road-bands':['road-bands.js'],
  // Audio DSP stays isolated: it is a one-way dependency from the audio path.
  'strada-audio-dsp':[
    'sonic-traffic.js','sonic-road.js','sonic-weather.js','sonic-ambience.js'
  ]
}
const chunkByFile=new Map(Object.entries(groups).flatMap(([chunk,files])=>files.map(file=>[file,chunk])))

export default defineConfig({
  root,
  base:'./',
  build:{
    outDir:resolve(process.cwd(),'dist'),
    emptyOutDir:true,
    sourcemap:false,
    rollupOptions:{
      output:{
        // Let Rollup place the mutually-referencing world, vehicle, effects
        // and cockpit modules from their actual import graph. Pinning those
        // families to separate manual chunks created cross-chunk cycles.
        manualChunks(id){
          if(id.includes('/node_modules/three/'))return 'three-engine'
          if(id.includes('/node_modules/qrcode-generator/'))return 'qr-code'
          const file=id.slice(id.lastIndexOf('/')+1)
          return chunkByFile.get(file)
        }
      }
    }
  }
})
