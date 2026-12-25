import fs from 'fs';

const dev = process.env.ROLLDOWN_WATCH === 'true' || process.env.DEV === 'true';
const outDir = 'public';

export default {
  input: 'src/index.js',
  output: {
    dir: outDir,
    format: 'iife',
    name: 'main',
    sourcemap: dev,
    entryFileNames: 'main.[hash].js',
    assetFileNames: '[name][extname]',
    minify: true,
  },
  plugins: [
    {
      name: 'emit-html',
      generateBundle(_, bundle) {
        const entry = Object.values(bundle).find(
          (chunk) => chunk.type === 'chunk' && chunk.isEntry
        );
        let html = fs.readFileSync('src/index.html', 'utf-8');
        html = html.replace(
          '<!-- scripts -->',
          `<script src="./${entry.fileName}"></script>`
        );
        this.emitFile({
          type: 'asset',
          fileName: 'index.html',
          source: html,
        });
      },
    },
  ],
};
