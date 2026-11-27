import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export function developmentServer(env = {}) {
  return {
    // LAN exposure is opt-in through DEV_HOST or `npm run dev:lan`.
    host: env.DEV_HOST || '127.0.0.1',
    port: 5173,
    strictPort: true,
    proxy: {
      '/api': {
        target: env.DEV_API_TARGET || 'http://127.0.0.1:5050',
        // Preserve the browser's Origin so Express can enforce its allowlist.
        changeOrigin: false,
        configure(proxy) {
          proxy.on('error', (_error, _request, response) => {
            if (typeof response.writeHead === 'function' && !response.headersSent) {
              response.writeHead(502, { 'Content-Type': 'application/json' });
              response.end(JSON.stringify({ error: 'The Planora API is unavailable. Start Express on port 5050.' }));
            }
          });
        },
      },
    },
  };
}

export default defineConfig(({ mode }) => ({
  plugins: [react()],
  server: developmentServer(loadEnv(mode, process.cwd(), '')),
  preview: { host: '127.0.0.1', port: 4173, strictPort: true },
}));
