import { defineConfig } from 'vite';

// base './' lets the built site run from any folder or host
export default defineConfig({ base: './', build: { rolldownOptions: { input: ['index.html', 'about.html', 'research.html', 'projects.html'] }, chunkSizeWarningLimit: 800 } });
