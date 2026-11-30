import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  // GitHub Pages base URL: when deployed to https://<username>.github.io/ours-expense-tracker/,
  // base can be set via VITE_BASE_PATH or defaults to relative './' for portable hosting.
  base: process.env.VITE_BASE_PATH || './',
  server: {
    port: 3000,
    proxy: {
      '/api': {
        target: 'http://localhost:8787',
        changeOrigin: true,
      },
    },
  },
});
