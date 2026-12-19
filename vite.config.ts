import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  // Relative base ensures seamless deployment to GitHub Pages subpaths & custom domains
  base: './',
  plugins: [react(), tailwindcss()],
});
