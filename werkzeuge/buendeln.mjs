// Gemeinsame Einstellungen zum Bündeln (esbuild): für den Testserver und für die fertige Datei.
import * as esbuild from 'esbuild';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const WURZEL = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

// import quelle from 'arbeiter:./datei.js'  ->  fertig gebündelter Quelltext als Zeichenkette (für Web Worker)
const arbeiterPlugin = (klein) => ({
  name: 'arbeiter',
  setup(bau) {
    bau.onResolve({ filter: /^arbeiter:/ }, (a) => ({
      path: path.resolve(a.resolveDir, a.path.slice('arbeiter:'.length)), namespace: 'arbeiter',
    }));
    bau.onLoad({ filter: /.*/, namespace: 'arbeiter' }, async (a) => {
      const r = await esbuild.build({ entryPoints: [a.path], bundle: true, write: false, format: 'iife', minify: klein, target: 'es2022', loader: { '.glsl': 'text' } });
      return { contents: r.outputFiles[0].text, loader: 'text', watchFiles: [a.path] };
    });
  },
});

export async function buendle(eingang, { klein = false } = {}) {
  const r = await esbuild.build({
    entryPoints: [path.resolve(WURZEL, eingang)], bundle: true, write: false, format: klein ? 'iife' : 'esm', target: 'es2022',   // iife: in der fertigen Datei keine Namen nach außen geben (ein gekürzter Name wie „top“ wäre sonst ein Fehler)
    minify: klein, sourcemap: klein ? false : 'inline', legalComments: klein ? 'none' : 'inline',
    loader: { '.glsl': 'text', '.css': 'text', '.svg': 'text', '.woff2': 'dataurl', '.jpg': 'dataurl' }, plugins: [arbeiterPlugin(klein)], logLevel: 'silent',
  });
  return r.outputFiles[0].text;
}
