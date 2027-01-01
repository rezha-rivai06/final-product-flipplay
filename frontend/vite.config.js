import { resolve } from 'node:path';
import { defineConfig } from 'vite';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
    root: resolve(__dirname, 'src'),
    envDir: __dirname,
    plugins: [tailwindcss()],
    build: {
        outDir: resolve(__dirname, 'dist'),
        emptyOutDir: true,
        rollupOptions: {
            input: {
                main: resolve(__dirname, 'src/index.html'),
                login: resolve(__dirname, 'src/login.html'),
                register: resolve(__dirname, 'src/register.html'),
                creator: resolve(__dirname, 'src/creator.html'),
                usulan: resolve(__dirname, 'src/usulan.html'),
            },
        },
    },
});
