import { defineConfig } from 'vite';

export default defineConfig({
  base: '/english-phoneme-converter/',
  build: {
    outDir: 'docs',
    emptyOutDir: true,
  },
});
