import type { OcrLine } from '@pos/shared';

/**
 * Reads the text on a menu photo, in this browser, with the free tesseract.js reader.
 * The photo never leaves the tablet and no paid service is used. The reader's files are
 * served from this site (/ocr, copied at build time by scripts/copy-ocr-assets.mjs).
 *
 * Good at: printed English and prices, printed Urdu in Naskh letters.
 * Weak at: Nastaliq (calligraphy) Urdu, handwriting, very dark or tilted photos.
 */
export async function readMenuPhoto(file: File, onProgress: (share: number) => void): Promise<OcrLine[]> {
  const image = await toCanvas(file);
  const { createWorker } = await import('tesseract.js');
  const worker = await createWorker(['eng', 'urd'], 1, {
    workerPath: '/ocr/worker.min.js',
    corePath: '/ocr/core',
    langPath: '/ocr/lang',
    gzip: true,
    logger: (m: { status: string; progress: number }) => {
      // Loading the reader is quick after the first time (the browser keeps it); reading is the long part.
      if (m.status === 'recognizing text') onProgress(0.1 + m.progress * 0.9);
      else if (m.status.startsWith('load')) onProgress(Math.min(0.1, m.progress * 0.1));
    },
  });
  try {
    const { data } = await worker.recognize(image, {}, { blocks: true, text: false });
    const lines: OcrLine[] = [];
    for (const block of data.blocks ?? [])
      for (const para of block.paragraphs)
        for (const line of para.lines)
          lines.push({
            height: line.bbox.y1 - line.bbox.y0,
            words: line.words.map((w) => ({ text: w.text, confidence: w.confidence, x0: w.bbox.x0, x1: w.bbox.x1 })),
          });
    return lines;
  } finally {
    await worker.terminate();
  }
}

/** Upright (phone photos carry a rotation tag) and a size the reader handles well: 1400 to 2400 px on the long side. */
async function toCanvas(file: File) {
  const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
  const long = Math.max(bitmap.width, bitmap.height);
  const scale = long > 2400 ? 2400 / long : long < 1400 ? 1400 / long : 1;
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return canvas;
}
