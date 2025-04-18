import { defineConfig } from 'vite';

export default defineConfig({
  build: {
    outDir: 'dist',
    lib: {
      entry: './server.js',
      name: 'js-mcp-server',
      fileName: 'bundled',
      formats: ['es']
    },
    rollupOptions: {
      external: [/^comapi:.*/, /^wasi:.*/]
    }
  }
});
