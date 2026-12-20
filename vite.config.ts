import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { createApi } from './server/api';

export default defineConfig({
  plugins: [react(), {
    name: 'maybeck-api',
    async configureServer(server) {
      if (process.env.VITEST) return;
      const api = await createApi();
      server.middlewares.use(api.app);
      server.httpServer?.once('close', () => { void api.close(); });
    },
  }],
});
