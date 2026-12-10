import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';

const isGitHubActions = process.env.GITHUB_ACTIONS === 'true';
const base = process.env.ASTRO_BASE ?? (isGitHubActions ? '/Portfolio' : '/');

const isBuild = process.argv.includes('build') || process.env.NODE_ENV === 'production';

export default defineConfig({
  site: 'https://ajaykewat.github.io',
  base,
  output: 'static',
  compressHTML: true,
  vite: {
    plugins: [tailwindcss()],
    css: {
      devSourcemap: false,
    },
    esbuild: isBuild
      ? {
          legalComments: 'none',
          drop: ['console'],
        }
      : undefined,
    build: {
      sourcemap: false,
      minify: 'esbuild',
      cssMinify: true,
      rollupOptions: {
        output: {
          entryFileNames: '_astro/[hash].js',
          chunkFileNames: '_astro/[hash].js',
          assetFileNames: '_astro/[hash][extname]',
        },
      },
    },
  },
});
