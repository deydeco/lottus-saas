import { defineConfig } from 'vite';
import laravel from 'laravel-vite-plugin';
import react from '@vitejs/plugin-react';

export default defineConfig({
    server: {
        host: '0.0.0.0', // Esto permite conexiones desde cualquier IP de la red
        hmr: {
            host: '192.168.1.101', // La IP de tu PC para que el otro equipo sepa dónde buscar el JS
        },
    },
    plugins: [
        laravel({
            input: 'resources/js/app.jsx',
            refresh: true,
        }),
        react(),
    ],
});
