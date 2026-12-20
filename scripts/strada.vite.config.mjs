import {resolve} from 'node:path'
import {defineConfig} from 'vite'

const root=process.env.ZA_STRADA_ROOT
if(!root)throw new Error('ZA_STRADA_ROOT must point to the pinned STRADA source tree.')

const groups={
  // These leaf modules have no relative imports in the pinned STRADA source.
  // Keeping them outside the world cluster creates one-way edges only.
  'strada-road-hardware':['road-hardware.js'],
  'strada-sign-kits':['sign-kits.js'],
  'strada-road-bands':['road-bands.js'],
  'strada-world':[
    'villages.js','nature.js','vegetation.js','landscape.js',
    'bridges.js','basin.js','tunnels.js','surface.js','light.js','riva.js','riva-sites.js',
    'road.js','soil.js','soil-view.js','meadow.js','ivy.js','sprigs.js',
    'sottobosco.js','stella.js','funivia.js','forte.js','porto.js','cascata.js','bosco.js',
    'crinale.js','argine.js','falesia.js','pietra.js','signage.js','nature-lod.js',
    'coach-lod.js','scatter.js','leaves.js','underplant.js','bedding.js'
  ],
  'strada-cockpit':[
    'cockpit.js','cockpit-dials.js','cockpit-grain.js','cockpit-hands.js','cockpit-weather.js',
    'glazing.js','instruments.js','instrument-type.js','lamp-glass.js','lens.js','optics.js'
  ],
  'strada-effects':[
    'crash-fx.js','crash-shaders.js','crash-bodies.js','crash-road.js','crash-skin.js',
    'crash-trim.js','crash-wear.js','crash-chips.js','damage.js','damage-core.js',
    'damage-glass.js','damage-lenses.js','damage-trim.js','debris.js','contact-trails.js',
    'contact.js','incident.js','dent-lamps.js','patina.js'
  ],
  'strada-audio-dsp':[
    'sonic-traffic.js','sonic-road.js','sonic-weather.js','sonic-ambience.js'
  ],
  'strada-vehicles':[
    'motor.js','chassis.js','ride.js','thermals.js','aero.js','flex.js','wishbone.js',
    'calipers.js','rolling.js','rim.js','glance.js','livery.js','sonic-power.js'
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
