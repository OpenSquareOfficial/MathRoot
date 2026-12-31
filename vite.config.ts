import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Static hosting compatible (GitHub Pages, Netlify, Vercel, etc.)
export default defineConfig({
  base: './',
  plugins: [react()],
  build: {
    outDir: 'dist',
    sourcemap: false,
  },
});
