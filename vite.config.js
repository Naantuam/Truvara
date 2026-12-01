import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(),
       tailwindcss(),
  ],
  // Development only: forwards the frontend's "/api" calls to the backend
  // running on this machine, so the app works from this laptop and from a
  // phone on the same Wi-Fi alike (see src/api.js). The browser's Origin
  // header is dropped on the way: the request now comes from the dev server
  // itself, so the backend's CORS list doesn't need the laptop's changing
  // network address. Has no effect on the Vercel build.
  server: {
    proxy: {
      "/api": {
        target: "http://127.0.0.1:8000",
        configure: (proxy) => {
          proxy.on("proxyReq", (proxyReq) => proxyReq.removeHeader("origin"));
        },
      },
    },
  },
})