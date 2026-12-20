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
    rollupOptions:{}
  }
})
