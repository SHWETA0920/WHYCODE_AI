// vite.config.js
// Proxies all /api calls to your Express backend on port 3000
// so you never deal with CORS in development.

import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:3000',  // your Express backend port
        changeOrigin: true,
      },
    },
  },
});
