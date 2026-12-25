import esbuild, { minify as esbuildMinify } from 'rollup-plugin-esbuild';
import fs from 'fs';
import html, { makeHtmlAttributes } from '@rollup/plugin-html';
import serve from 'rollup-plugin-serve';
import livereload from 'rollup-plugin-livereload';

const dev = process.env.ROLLUP_WATCH === 'true' || process.env.DEV === 'true';
const outDir = 'public';

export default {
  input: 'src/index.js',
  output: {
    dir: outDir,
    format: 'iife',
    name: 'main',
    sourcemap: dev,
    entryFileNames: 'main.[hash].js',
    assetFileNames: '[name][extname]'
  },
  plugins: [
    esbuild({
      target: 'es2022',
      sourceMap: dev,
    }),

    html({
      title: 'Fruit Ninja',
      fileName: 'index.html',
      template: ({ attributes, files, publicPath, title }) => {
        const scripts = (files.js || [])
          .map(({ fileName }) => `<script src="${publicPath}${fileName}"${makeHtmlAttributes(attributes.script)}></script>`)
          .join('\n');

        let rawHtml = fs.readFileSync('src/index.html', 'utf-8');
        return rawHtml.replace('<!-- scripts -->', scripts);
      }
    }),

    !dev && esbuildMinify({
      target: 'es2022',
    }),
    dev && serve({
      contentBase: outDir,
      port: 5000,
      open: false,
    }),
    dev && livereload(outDir),
  ].filter(Boolean),
  onwarn(warning, warn) {
    if (warning.code === 'CIRCULAR_DEPENDENCY') return;
    warn(warning);
  }
};
