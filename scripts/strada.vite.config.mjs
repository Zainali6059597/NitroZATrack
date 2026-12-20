import {resolve} from 'node:path'
import {defineConfig} from 'vite'

const root=process.env.ZA_STRADA_ROOT
if(!root)throw new Error('ZA_STRADA_ROOT must point to the pinned STRADA source tree.')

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
        }
      }
    }
  }
})
