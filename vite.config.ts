import { defineConfig } from 'vite';

export default defineConfig({
  // Relative assets also work beneath a future GitHub Pages /MoonDeath/ path.
  base: './',
  server: { port: 5173, strictPort: true },
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: { groups: [{ name: 'phaser', test: /node_modules[\\/]phaser[\\/]/ }] },
      },
    },
    // Phaser is intentionally a separate, cached engine chunk.
    chunkSizeWarningLimit: 1800,
  },
});
