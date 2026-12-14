import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
export default defineConfig({ plugins: [react()], resolve: { alias: {
  '@pulse/shared': '../../packages/shared/src', '@pulse/ui': '../../packages/ui/src' } } });
