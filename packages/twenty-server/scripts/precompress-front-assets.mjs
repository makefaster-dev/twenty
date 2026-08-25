#!/usr/bin/env node
// Pre-generates .br and .gz siblings for the frontend build so the server can
// serve compressed bytes without spending CPU per request.
// Usage: node scripts/precompress-front-assets.mjs [frontDir]

import { promises as fs } from 'fs';
import path from 'path';
import { promisify } from 'util';
import zlib from 'zlib';

const brotli = promisify(zlib.brotliCompress);
const gzip = promisify(zlib.gzip);

const COMPRESSIBLE_EXTENSIONS = new Set([
  '.js',
  '.mjs',
  '.css',
  '.html',
  '.json',
  '.svg',
  '.txt',
  '.webmanifest',
  '.map',
]);

// Below this size the sibling saves less than a packet.
const MIN_SIZE_BYTES = 1024;

const frontDir =
  process.argv[2] ?? path.join(import.meta.dirname, '..', 'dist', 'front');

const walk = async (dir) => {
  const entries = await fs.readdir(dir, { withFileTypes: true });
  const files = await Promise.all(
    entries.map((entry) => {
      const fullPath = path.join(dir, entry.name);

      return entry.isDirectory() ? walk(fullPath) : [fullPath];
    }),
  );

  return files.flat();
};

const files = (await walk(frontDir)).filter(
  (file) =>
    COMPRESSIBLE_EXTENSIONS.has(path.extname(file)) &&
    !file.endsWith('.br') &&
    !file.endsWith('.gz'),
);

let compressed = 0;

for (const file of files) {
  const source = await fs.readFile(file);

  if (source.length < MIN_SIZE_BYTES) {
    continue;
  }

  const [brotliBuffer, gzipBuffer] = await Promise.all([
    brotli(source, {
      params: {
        [zlib.constants.BROTLI_PARAM_QUALITY]: 11,
        [zlib.constants.BROTLI_PARAM_SIZE_HINT]: source.length,
      },
    }),
    gzip(source, { level: 9 }),
  ]);

  await Promise.all([
    fs.writeFile(`${file}.br`, brotliBuffer),
    fs.writeFile(`${file}.gz`, gzipBuffer),
  ]);
  compressed += 1;
}

// oxlint-disable-next-line no-console
console.log(`precompressed ${compressed} files under ${frontDir}`);
