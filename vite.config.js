import { defineConfig } from 'vite'
import { resolve } from 'node:path'

export default defineConfig({
  base: './',
  build: {
    rollupOptions: {
      input: {
        main: resolve(process.cwd(), 'index.html'),
        drive: resolve(process.cwd(), 'za-drive.html'),
        webglDiagnostics: resolve(process.cwd(), 'webgl-diagnostics.html')
      }
    }
  }
})
