import { fileURLToPath, URL } from 'node:url'
import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig(({ mode }) => {
  const frontendRoot = fileURLToPath(new URL('.', import.meta.url))
  const frontendEnv = loadEnv(mode, frontendRoot, '')
  const backendTarget = frontendEnv.VITE_DEV_PROXY_TARGET || frontendEnv.VITE_BACKEND_ORIGIN
  const proxy = backendTarget ? {
    '/api': {
      target: backendTarget,
      changeOrigin: true,
    },
    '/uploads': {
      target: backendTarget,
      changeOrigin: true,
    },
    '/socket.io': {
      target: backendTarget,
      changeOrigin: true,
      ws: true,
    }
  } : undefined

  return {
    plugins: [react()],
    resolve: {
      alias: {
        '@': fileURLToPath(new URL('./src', import.meta.url))
      }
    },
    server: {
      port: 5173,
      proxy
    }
  }
})
