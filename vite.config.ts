import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import path from 'path';

export default defineConfig({
	plugins: [react(), tailwindcss()],
	resolve: {
		alias: {
			'@': path.resolve(__dirname, './src'),
		},
	},
	build: {
		chunkSizeWarningLimit: 800,
		rollupOptions: {
			output: {
				manualChunks(id) {
					if (id.includes('node_modules/three')) return 'three';
					if (id.includes('node_modules/@firebase/firestore') || id.includes('node_modules/firebase/firestore')) {
						return 'firestore';
					}
					if (id.includes('node_modules/@firebase') || id.includes('node_modules/firebase')) {
						return 'firebase';
					}
				},
			},
		},
	},
});
