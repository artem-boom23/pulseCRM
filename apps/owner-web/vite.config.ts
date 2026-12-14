import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@pulse/shared': path.resolve(__dirname, '../../packages/shared/src'),
      '@pulse/ui': path.resolve(__dirname, '../../packages/ui/src'),
    },
  },
});
