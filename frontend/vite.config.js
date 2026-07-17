import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    // Vite blocks requests with an unrecognised Host header by default
    // (DNS-rebinding protection) — needed here since the dev server is
    // being shared through a tunnel with a non-localhost hostname.
    allowedHosts: ['.loca.lt'],
    proxy: {
      '/api': {
        target: 'http://localhost:3001',
        changeOrigin: true,
      },
    },
  },
});
