import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import {defineConfig} from 'vite';

export default defineConfig(() => {
  return {
    plugins: [react(), tailwindcss()],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      hmr: process.env.DISABLE_HMR !== 'true',
      proxy: {
        '/api/whisper': {
          target: 'http://127.0.0.1:7860',
          changeOrigin: true,
          rewrite: (path) => path.replace(/^\/api\/whisper/, ''),
        },
      },
    },
  };
});
