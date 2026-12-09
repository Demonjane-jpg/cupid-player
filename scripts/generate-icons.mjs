import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const rootDir = process.cwd();
const iconsDir = path.join(rootDir, 'resources', 'icons');
const binDir = path.join(rootDir, 'resources', 'bin');
const sourceIconPath = path.join(iconsDir, 'source-icon.png');

fs.mkdirSync(iconsDir, { recursive: true });
fs.mkdirSync(binDir, { recursive: true });

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let k = 0; k < 8; k++) {
      c = (c >>> 1) ^ (0xedb88320 & -(c & 1));
    }
  }
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const typeBuf = Buffer.from(type, 'ascii');
  const lenBuf = Buffer.alloc(4);
  lenBuf.writeUInt32BE(data.length, 0);
  const crcInput = Buffer.concat([typeBuf, data]);
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(crcInput), 0);
  return Buffer.concat([lenBuf, typeBuf, data, crcBuf]);
}

function encodePng(width, height, rgba) {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    raw[y * (stride + 1)] = 0; // filter none
    rgba.copy(raw, y * (stride + 1) + 1, y * stride, (y + 1) * stride);
  }
  const idat = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([
    signature,
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', idat),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}

function paethPredictor(a, b, c) {
  const p = a + b - c;
  const pa = Math.abs(p - a);
  const pb = Math.abs(p - b);
  const pc = Math.abs(p - c);
  if (pa <= pb && pa <= pc) return a;
  if (pb <= pc) return b;
  return c;
}

/**
 * Pure-Node PNG decoder supporting 8-bit RGB, RGBA, Grayscale, Grayscale+Alpha, and Indexed PNGs
 * across all 5 standard PNG scanline filters (None, Sub, Up, Average, Paeth).
 */
function decodePng(buf) {
  const sig = [137, 80, 78, 71, 13, 10, 26, 10];
  for (let i = 0; i < 8; i++) {
    if (buf[i] !== sig[i]) throw new Error('Invalid PNG signature');
  }

  let offset = 8;
  let width = 0;
  let height = 0;
  let bitDepth = 8;
  let colorType = 6;
  let palette = null;
  let trns = null;
  const idatParts = [];

  while (offset < buf.length) {
    const length = buf.readUInt32BE(offset);
    const type = buf.toString('ascii', offset + 4, offset + 8);
    const data = buf.subarray(offset + 8, offset + 8 + length);
    offset += 12 + length;

    if (type === 'IHDR') {
      width = data.readUInt32BE(0);
      height = data.readUInt32BE(4);
      bitDepth = data[8];
      colorType = data[9];
      if (bitDepth !== 8) throw new Error(`Unsupported PNG bit depth: ${bitDepth}`);
    } else if (type === 'PLTE') {
      palette = data;
    } else if (type === 'tRNS') {
      trns = data;
    } else if (type === 'IDAT') {
      idatParts.push(data);
    } else if (type === 'IEND') {
      break;
    }
  }

  const bppByType = { 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 };
  const bpp = bppByType[colorType];
  if (!bpp) throw new Error(`Unsupported PNG color type: ${colorType}`);

  const raw = zlib.inflateSync(Buffer.concat(idatParts));
  const scanLen = width * bpp;
  const recon = Buffer.alloc(height * scanLen);

  for (let y = 0; y < height; y++) {
    const rowStart = y * (scanLen + 1);
    const filter = raw[rowStart];
    const dstStart = y * scanLen;
    const prevStart = (y - 1) * scanLen;

    for (let x = 0; x < scanLen; x++) {
      const val = raw[rowStart + 1 + x];
      const a = x >= bpp ? recon[dstStart + x - bpp] : 0;
      const b = y > 0 ? recon[prevStart + x] : 0;
      const c = y > 0 && x >= bpp ? recon[prevStart + x - bpp] : 0;

      let out = val;
      if (filter === 1) out = (val + a) & 0xff;
      else if (filter === 2) out = (val + b) & 0xff;
      else if (filter === 3) out = (val + ((a + b) >> 1)) & 0xff;
      else if (filter === 4) out = (val + paethPredictor(a, b, c)) & 0xff;
      recon[dstStart + x] = out;
    }
  }

  const rgba = Buffer.alloc(width * height * 4);
  for (let i = 0; i < width * height; i++) {
    const di = i * 4;
    if (colorType === 6) {
      rgba[di] = recon[di];
      rgba[di + 1] = recon[di + 1];
      rgba[di + 2] = recon[di + 2];
      rgba[di + 3] = recon[di + 3];
    } else if (colorType === 2) {
      const si = i * 3;
      rgba[di] = recon[si];
      rgba[di + 1] = recon[si + 1];
      rgba[di + 2] = recon[si + 2];
      rgba[di + 3] = 255;
    } else if (colorType === 3 && palette) {
      const pi = recon[i];
      rgba[di] = palette[pi * 3];
      rgba[di + 1] = palette[pi * 3 + 1];
      rgba[di + 2] = palette[pi * 3 + 2];
      rgba[di + 3] = trns && pi < trns.length ? trns[pi] : 255;
    } else if (colorType === 4) {
      const si = i * 2;
      rgba[di] = recon[si];
      rgba[di + 1] = recon[si];
      rgba[di + 2] = recon[si];
      rgba[di + 3] = recon[si + 1];
    } else if (colorType === 0) {
      const g = recon[i];
      rgba[di] = g;
      rgba[di + 1] = g;
      rgba[di + 2] = g;
      rgba[di + 3] = 255;
    }
  }

  return { width, height, rgba };
}

/**
 * Strips any solid/white exterior background using edge-connected flood fill while preserving
 * interior highlights (blossom petals, light pink reflections, heart details).
 */
function stripExteriorBackground(width, height, rgba) {
  const out = Buffer.from(rgba);
  const visited = new Uint8Array(width * height);
  const queue = new Int32Array(width * height);
  let head = 0;
  let tail = 0;

  // Sample average of opaque corner pixels as reference background color (usually white #FFFFFF)
  const corners = [
    0,
    width - 1,
    (height - 1) * width,
    height * width - 1,
  ];
  let bgR = 255;
  let bgG = 255;
  let bgB = 255;
  for (const cIdx of corners) {
    if (out[cIdx * 4 + 3] > 200) {
      bgR = out[cIdx * 4];
      bgG = out[cIdx * 4 + 1];
      bgB = out[cIdx * 4 + 2];
      break;
    }
  }

  const isBgLike = (pIdx) => {
    const o = pIdx * 4;
    const a = out[o + 3];
    if (a < 24) return true;
    const r = out[o];
    const g = out[o + 1];
    const b = out[o + 2];
    const dist = Math.abs(r - bgR) + Math.abs(g - bgG) + Math.abs(b - bgB);
    return dist <= 72 && r > 215 && g > 215 && b > 215;
  };

  const enqueue = (x, y) => {
    if (x < 0 || y < 0 || x >= width || y >= height) return;
    const pIdx = y * width + x;
    if (visited[pIdx]) return;
    if (!isBgLike(pIdx)) return;
    visited[pIdx] = 1;
    queue[tail++] = pIdx;
  };

  // Seed along all 4 border edges
  for (let x = 0; x < width; x++) {
    enqueue(x, 0);
    enqueue(x, height - 1);
  }
  for (let y = 0; y < height; y++) {
    enqueue(0, y);
    enqueue(width - 1, y);
  }

  while (head < tail) {
    const pIdx = queue[head++];
    out[pIdx * 4 + 3] = 0;
    const x = pIdx % width;
    const y = (pIdx - x) / width;
    enqueue(x + 1, y);
    enqueue(x - 1, y);
    enqueue(x, y + 1);
    enqueue(x, y - 1);
  }

  // Clean 1px white anti-aliased halo touching transparent exterior
  const haloMask = new Uint8Array(width * height);
  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const pIdx = y * width + x;
      const o = pIdx * 4;
      if (out[o + 3] === 0) continue;
      const r = out[o];
      const g = out[o + 1];
      const b = out[o + 2];
      const nearWhite = r > 228 && g > 224 && b > 224;
      if (!nearWhite) continue;
      const touchesTransparent =
        out[(pIdx - 1) * 4 + 3] === 0 ||
        out[(pIdx + 1) * 4 + 3] === 0 ||
        out[(pIdx - width) * 4 + 3] === 0 ||
        out[(pIdx + width) * 4 + 3] === 0;
      if (touchesTransparent) {
        haloMask[pIdx] = 1;
      }
    }
  }
  for (let i = 0; i < haloMask.length; i++) {
    if (haloMask[i]) out[i * 4 + 3] = 0;
  }

  return out;
}

/**
 * Tightly crops transparent padding and places the artwork centered inside a square RGBA buffer
 * with clean area-averaged downsampling to targetSize x targetSize.
 */
function renderCroppedSquare(srcW, srcH, srcRgba, targetSize, padRatio = 0.04) {
  let minX = srcW;
  let minY = srcH;
  let maxX = -1;
  let maxY = -1;

  for (let y = 0; y < srcH; y++) {
    for (let x = 0; x < srcW; x++) {
      if (srcRgba[(y * srcW + x) * 4 + 3] > 20) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  if (maxX < minX || maxY < minY) {
    return Buffer.alloc(targetSize * targetSize * 4);
  }

  const cropW = maxX - minX + 1;
  const cropH = maxY - minY + 1;
  const side = Math.max(cropW, cropH);
  const padPx = Math.round(side * padRatio);
  const fullSide = side + padPx * 2;
  const offsetX = Math.floor((fullSide - cropW) / 2);
  const offsetY = Math.floor((fullSide - cropH) / 2);

  const dst = Buffer.alloc(targetSize * targetSize * 4);
  const scale = fullSide / targetSize;

  for (let ty = 0; ty < targetSize; ty++) {
    const sy0 = ty * scale;
    const sy1 = (ty + 1) * scale;
    const iy0 = Math.floor(sy0);
    const iy1 = Math.max(iy0 + 1, Math.ceil(sy1));

    for (let tx = 0; tx < targetSize; tx++) {
      const sx0 = tx * scale;
      const sx1 = (tx + 1) * scale;
      const ix0 = Math.floor(sx0);
      const ix1 = Math.max(ix0 + 1, Math.ceil(sx1));

      let sumR = 0;
      let sumG = 0;
      let sumB = 0;
      let sumA = 0;
      let count = 0;

      for (let sy = iy0; sy < iy1; sy++) {
        const srcY = minY + (sy - offsetY);
        for (let sx = ix0; sx < ix1; sx++) {
          const srcX = minX + (sx - offsetX);
          count++;
          if (srcX >= minX && srcX <= maxX && srcY >= minY && srcY <= maxY) {
            const si = (srcY * srcW + srcX) * 4;
            const a = srcRgba[si + 3] / 255;
            sumR += srcRgba[si] * a;
            sumG += srcRgba[si + 1] * a;
            sumB += srcRgba[si + 2] * a;
            sumA += a;
          }
        }
      }

      const di = (ty * targetSize + tx) * 4;
      const avgA = count > 0 ? sumA / count : 0;
      if (avgA > 0.02) {
        dst[di] = Math.min(255, Math.round(sumR / sumA));
        dst[di + 1] = Math.min(255, Math.round(sumG / sumA));
        dst[di + 2] = Math.min(255, Math.round(sumB / sumA));
        dst[di + 3] = Math.min(255, Math.round(avgA * 255));
      }
    }
  }

  return dst;
}

function encodeIco(pngBuffersWithSizes) {
  const count = pngBuffersWithSizes.length;
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2); // ICO type
  header.writeUInt16LE(count, 4);

  const dirEntries = Buffer.alloc(16 * count);
  let offset = 6 + 16 * count;
  const payloads = [];

  pngBuffersWithSizes.forEach(({ size, png }, i) => {
    const base = i * 16;
    dirEntries[base] = size >= 256 ? 0 : size;
    dirEntries[base + 1] = size >= 256 ? 0 : size;
    dirEntries[base + 2] = 0;
    dirEntries[base + 3] = 0;
    dirEntries.writeUInt16LE(1, base + 4);
    dirEntries.writeUInt16LE(32, base + 6);
    dirEntries.writeUInt32LE(png.length, base + 8);
    dirEntries.writeUInt32LE(offset, base + 12);
    offset += png.length;
    payloads.push(png);
  });

  return Buffer.concat([header, dirEntries, ...payloads]);
}

if (!fs.existsSync(sourceIconPath)) {
  throw new Error(`Missing source icon at ${sourceIconPath}`);
}

const decoded = decodePng(fs.readFileSync(sourceIconPath));
const cleanRgba = stripExteriorBackground(decoded.width, decoded.height, decoded.rgba);

const sizes = [16, 24, 32, 48, 64, 128, 256, 512];
const icoFrames = [];

for (const size of sizes) {
  const rgba = renderCroppedSquare(decoded.width, decoded.height, cleanRgba, size, 0.04);
  const png = encodePng(size, size, rgba);
  fs.writeFileSync(path.join(iconsDir, `${size}x${size}.png`), png);
  if (size === 256) {
    fs.writeFileSync(path.join(iconsDir, 'icon.png'), png);
  }
  if ([16, 32, 48, 64, 256].includes(size)) {
    icoFrames.push({ size, png });
  }
}

fs.writeFileSync(path.join(iconsDir, 'icon.ico'), encodeIco(icoFrames));

// Transparent tray icons (slightly tighter crop so it reads clearly at 16px/32px)
for (const [name, sz] of [
  ['tray.png', 16],
  ['tray@2x.png', 32],
]) {
  const rgba = renderCroppedSquare(decoded.width, decoded.height, cleanRgba, sz, 0.02);
  fs.writeFileSync(path.join(iconsDir, name), encodePng(sz, sz, rgba));
}

// Placeholder keep file in resources/bin so extraResources always succeeds
const keepPath = path.join(binDir, '.keep');
if (!fs.existsSync(keepPath)) {
  fs.writeFileSync(keepPath, 'cupid-player native helper directory\n');
}

console.log(
  `[generate-icons] Built transparent Windows .ico, Linux PNG set, and tray icons from source-icon.png (${decoded.width}x${decoded.height}).`
);
