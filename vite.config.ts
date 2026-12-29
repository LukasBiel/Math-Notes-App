import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: { '/api': 'http://localhost:8787', '/site': 'http://localhost:8787', '/play': 'http://localhost:8787' },
  },
});
