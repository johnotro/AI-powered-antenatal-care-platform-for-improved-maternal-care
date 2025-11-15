import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  optimizeDeps: {
    include: ['recharts'],
    force: true
  },
  server: {
    port: 5173,
    strictPort: false,
    hmr: {
      port: 5173,
      protocol: 'ws',
      host: 'localhost',
      clientPort: 5173
    }
  }
})



