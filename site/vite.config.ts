import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { defineConfig } from 'vite';

const SRC = resolve(import.meta.dirname, 'src');
// scripts/generate-pages.ts が書き出した HTML の一覧を、そのままビルドの入口にする
const pages = JSON.parse(readFileSync(resolve(SRC, '.pages.json'), 'utf8')) as string[];
const input = Object.fromEntries(pages.map((file) => [file.replace(/\.html$/, '').replaceAll('/', '_'), resolve(SRC, file)]));

export default defineConfig({
  root: SRC,
  publicDir: resolve(import.meta.dirname, 'public'),
  build: {
    outDir: resolve(import.meta.dirname, 'dist'),
    emptyOutDir: true,
    target: 'es2022',
    // Three.js は大きいので背景用の別ファイルに分け、最初の表示を軽くする
    chunkSizeWarningLimit: 700,
    rollupOptions: { input },
  },
  css: {
    preprocessorOptions: {
      scss: {},
    },
  },
});
