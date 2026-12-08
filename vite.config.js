import { defineConfig } from 'vite';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
    plugins: [tailwindcss()],
    oxc: {
        jsx: {
            runtime: 'automatic',
            importSource: 'preact',
        },
    },
    test: {
        environment: 'node',
        include: ['tests/**/*.test.{js,jsx}'],
    },
});
