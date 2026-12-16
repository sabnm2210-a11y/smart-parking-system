import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const apiProxy = {
    '/api': {
      target: env.VITE_DEV_PROXY_TARGET || 'http://localhost:8080',
      changeOrigin: true,
    },
  };

  return {
    plugins: [react()],
    server: {
      host: true,
      allowedHosts: true,
      proxy: apiProxy,
    },
    preview: {
      host: true,
      allowedHosts: true,
      proxy: apiProxy,
    },
  };
});
