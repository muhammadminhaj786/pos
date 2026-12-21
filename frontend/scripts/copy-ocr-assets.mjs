// Copies the free text reader (tesseract.js) into public/ocr so the menu photo import
// loads it from this site, not from a CDN. Runs before `next dev` and `next build`.
// Nothing here is committed: public/ocr is in .gitignore.
import { copyFileSync, mkdirSync, existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const out = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'ocr');
const pkgDir = (name) => dirname(require.resolve(`${name}/package.json`));

const files = [
  [join(pkgDir('tesseract.js'), 'dist', 'worker.min.js'), 'worker.min.js'],
  // Only the LSTM builds are used (oem 1). The browser picks one by what it supports.
  ...['tesseract-core-lstm.wasm.js', 'tesseract-core-simd-lstm.wasm.js', 'tesseract-core-relaxedsimd-lstm.wasm.js'].map((f) => [
    join(pkgDir('tesseract.js-core'), f),
    join('core', f),
  ]),
  // "best_int" language data: smaller and faster, nearly as accurate.
  [join(pkgDir('@tesseract.js-data/eng'), '4.0.0_best_int', 'eng.traineddata.gz'), join('lang', 'eng.traineddata.gz')],
  [join(pkgDir('@tesseract.js-data/urd'), '4.0.0_best_int', 'urd.traineddata.gz'), join('lang', 'urd.traineddata.gz')],
];

for (const [from, to] of files) {
  const dest = join(out, to);
  mkdirSync(dirname(dest), { recursive: true });
  if (!existsSync(from)) throw new Error(`OCR asset missing: ${from}`);
  copyFileSync(from, dest);
}
console.log(`ocr: copied ${files.length} files to public/ocr`);
