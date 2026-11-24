import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// O servidor não habilita CORS. Em desenvolvimento, o Vite repassa /api para ele,
// e o navegador só fala com a própria origem do front-end.
const servidor = process.env.API_URL ?? 'http://localhost:3000';

export default defineConfig({
    plugins: [react()],
    server: {
        port: 5173,
        proxy: {
            '/api': { target: servidor, changeOrigin: true, rewrite: (p) => p.replace(/^\/api/, '') },
        },
    },
});
