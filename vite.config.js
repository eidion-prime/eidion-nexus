import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({ base: process.env.VITE_BASE || '/',
  plugins: [react()],
  preview:{host:'0.0.0.0',port:5173,allowedHosts:['.app.github.dev'],proxy:{'/api':'http://localhost:8000'}},server: {
    host: '0.0.0.0',
    port: 5173,
    allowedHosts: ['.app.github.dev'],
    proxy: {
      '/api': 'http://localhost:8000',
    },
  },
})
