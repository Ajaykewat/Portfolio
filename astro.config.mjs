import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';

const isGitHubActions = process.env.GITHUB_ACTIONS === 'true';
const base = process.env.ASTRO_BASE ?? (isGitHubActions ? '/Portfolio' : '/');

export default defineConfig({
  site: 'https://ajaykewat.github.io',
  base,
  output: 'static',
  vite: {
    plugins: [tailwindcss()],
  },
});
