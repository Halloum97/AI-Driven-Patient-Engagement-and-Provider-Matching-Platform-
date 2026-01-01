import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react' // or '@vitejs/plugin-react-swc'

export default defineConfig({
    plugins: [react()],

    // Polyfill common Node globals some deps expect
    define: {
        'process.env.NODE_ENV': '"production"',
        'process.env': '{}',
        global: 'window',
    },

    build: {
        lib: {
            entry: 'src/main.jsx',
            name: 'SVTChat',
            formats: ['iife'],
            fileName: () => 'svt-chat.js',
        },
        rollupOptions: {
            external: [],
            output: {
                assetFileNames: 'svt-chat.[ext]',
                inlineDynamicImports: true,
            },
        },
        target: 'es2019',
    },

    // Make dev optimize step happy too
    optimizeDeps: {
        esbuildOptions: {
            define: { global: 'window' },
        },
    },
})