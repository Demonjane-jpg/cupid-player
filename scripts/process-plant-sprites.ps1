param(
    [Parameter(Mandatory = $true)]
    [string]$ManifestPath,
    [string]$OutDir = "src\renderer\assets\plants",
    [int]$TargetSize = 512
)

Add-Type -AssemblyName System.Drawing

$csharp = @"
using System;
using System.Collections.Generic;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Drawing.Imaging;
using System.IO;
using System.Runtime.InteropServices;

public static class StudioPlantMatter {
    private static Bitmap ExtractAndUpscaleCell(string sheetPath, int col, int row, int cols, int rows, int upscaleFactor, int topInsetPx) {
        using (Bitmap bmp = new Bitmap(sheetPath)) {
            int W = bmp.Width;
            int H = bmp.Height;

            // Exact 4x4 card grid measured on 843x1024 Cupid Player - Plants sheet
            double gridLeft = W * (28.0 / 843.0);
            double gridRight = W * (815.0 / 843.0);
            double gridTop = H * (248.0 / 1024.0);
            double gridBottom = H * (952.0 / 1024.0);
            double gutterX = W * (9.0 / 843.0);
            double gutterY = H * (9.0 / 1024.0);
            double cellW = (gridRight - gridLeft - gutterX * (cols - 1)) / cols;
            double cellH = (gridBottom - gridTop - gutterY * (rows - 1)) / rows;

            int x0 = (int)Math.Round(gridLeft + col * (cellW + gutterX));
            int x1 = (int)Math.Round(x0 + cellW);
            int y0 = (int)Math.Round(gridTop + row * (cellH + gutterY));
            int y1 = (int)Math.Round(y0 + cellH);

            // Detect actual card top border line near y0 so we NEVER include the top card border!
            int cardTop = y0;
            int scanTopMin = Math.Max(0, y0 - 8);
            int scanTopMax = Math.Min(H - 1, y0 + 16);
            int innerSpan = (x1 - x0) - 36;
            for (int y = scanTopMin; y <= scanTopMax; y++) {
                int borderHits = 0;
                for (int x = x0 + 18; x <= x1 - 18; x++) {
                    Color c = bmp.GetPixel(x, y);
                    // Card border line is a brownish line darker than the cream paper
                    if (c.R < 228 && c.G < 200 && c.B < 180) borderHits++;
                }
                if (borderHits > innerSpan * 0.65) {
                    cardTop = y;
                }
            }

            int ax0 = Math.Max(0, x0 + 7);
            int ax1 = Math.Min(W - 1, x1 - 7);
            int ay0 = Math.Max(0, cardTop + topInsetPx);

            // Detect top edge of bottom rounded label pill accurately
            int labelTop = y1 - (int)Math.Round(cellH * 0.21);
            int pillMinY = y1 - (int)Math.Round(cellH * 0.30);
            int pillMaxY = y1 - (int)Math.Round(cellH * 0.14);
            int spanW = ax1 - ax0;
            for (int y = pillMinY; y <= pillMaxY; y++) {
                int darkCount = 0;
                for (int x = ax0 + 14; x <= ax1 - 14; x++) {
                    Color c = bmp.GetPixel(x, y);
                    if (c.R + c.G + c.B < 520) darkCount++;
                }
                if (darkCount > spanW * 0.56) {
                    labelTop = y;
                    break;
                }
            }
            int ay1 = Math.Max(ay0 + 24, labelTop - 1);

            int cw = ax1 - ax0 + 1;
            int ch = ay1 - ay0 + 1;

            // Sample exact cream card paper color from top margin before upscaling
            long sR = 0, sG = 0, sB = 0; int sN = 0;
            for (int x = 22; x < cw - 22; x++) {
                for (int y = 0; y < 4; y++) {
                    Color c = bmp.GetPixel(ax0 + x, ay0 + y);
                    if (c.R > 225 && c.G > 200 && c.B > 175 && (c.R - c.B) >= 16) {
                        sR += c.R; sG += c.G; sB += c.B; sN++;
                    }
                }
            }
            Color bgCol = sN > 6
                ? Color.FromArgb(255, (int)(sR / sN), (int)(sG / sN), (int)(sB / sN))
                : Color.FromArgb(255, 252, 235, 214);

            int pad = 8;
            using (Bitmap cellBmp = new Bitmap(cw + pad * 2, ch + pad * 2, PixelFormat.Format32bppArgb)) {
                using (Graphics g = Graphics.FromImage(cellBmp)) {
                    g.Clear(bgCol);
                    g.DrawImage(bmp, new Rectangle(pad, pad, cw, ch), new Rectangle(ax0, ay0, cw, ch), GraphicsUnit.Pixel);
                    using (SolidBrush br = new SolidBrush(bgCol)) {
                        // Erase tiny top-left & top-right corner hearts
                        g.FillRectangle(br, pad, pad, 19, 19);
                        g.FillRectangle(br, pad + cw - 19, pad, 19, 19);
                    }
                }

                // 4x High-Quality Bicubic upscale so outlines become silky smooth curves before matting
                int upW = cellBmp.Width * upscaleFactor;
                int upH = cellBmp.Height * upscaleFactor;
                Bitmap upBmp = new Bitmap(upW, upH, PixelFormat.Format32bppArgb);
                using (Graphics g = Graphics.FromImage(upBmp)) {
                    g.CompositingQuality = CompositingQuality.HighQuality;
                    g.InterpolationMode = InterpolationMode.HighQualityBicubic;
                    g.SmoothingMode = SmoothingMode.HighQuality;
                    g.PixelOffsetMode = PixelOffsetMode.HighQuality;
                    g.DrawImage(cellBmp, new Rectangle(0, 0, upW, upH), new Rectangle(0, 0, cellBmp.Width, cellBmp.Height), GraphicsUnit.Pixel);
                }

                ApplyMildUnsharpMask(upBmp, 0.45);
                return upBmp;
            }
        }
    }

    private static void ApplyMildUnsharpMask(Bitmap bmp, double amount) {
        int W = bmp.Width, H = bmp.Height;
        var rect = new Rectangle(0, 0, W, H);
        var data = bmp.LockBits(rect, ImageLockMode.ReadWrite, PixelFormat.Format32bppArgb);
        int stride = data.Stride;
        byte[] src = new byte[Math.Abs(stride) * H];
        Marshal.Copy(data.Scan0, src, 0, src.Length);
        byte[] dst = (byte[])src.Clone();

        for (int y = 1; y < H - 1; y++) {
            for (int x = 1; x < W - 1; x++) {
                int o = y * stride + x * 4;
                for (int c = 0; c < 3; c++) {
                    int center = src[o + c];
                    int blur = (
                        src[o - 4 + c] + src[o + 4 + c] +
                        src[o - stride + c] + src[o + stride + c] +
                        src[o - stride - 4 + c] + src[o - stride + 4 + c] +
                        src[o + stride - 4 + c] + src[o + stride + 4 + c] +
                        center * 4
                    ) / 12;
                    int val = (int)Math.Round(center + amount * (center - blur));
                    dst[o + c] = (byte)Math.Max(0, Math.Min(255, val));
                }
            }
        }
        Marshal.Copy(dst, 0, data.Scan0, dst.Length);
        bmp.UnlockBits(data);
    }

    public static string ProcessPlantBitmap(
        Bitmap bmp,
        string outPath,
        int targetSize,
        bool keyInteriorHoles,
        bool isCreamCardBg,
        bool protectWhitePetals
    ) {
        int W = bmp.Width;
        int H = bmp.Height;
        var rect = new Rectangle(0, 0, W, H);
        var data = bmp.LockBits(rect, ImageLockMode.ReadOnly, PixelFormat.Format32bppArgb);
        int stride = data.Stride;
        byte[] raw = new byte[Math.Abs(stride) * H];
        Marshal.Copy(data.Scan0, raw, 0, raw.Length);
        bmp.UnlockBits(data);

        byte[] px = new byte[W * H * 4];
        for (int y = 0; y < H; y++) {
            Buffer.BlockCopy(raw, y * stride, px, y * W * 4, W * 4);
        }

        // Sample exterior border background color from all 4 corners
        long sumR = 0, sumG = 0, sumB = 0;
        int bgSamples = 0;
        Action<int, int> sampleCorner = (cx, cy) => {
            for (int dy = 0; dy < 12; dy++) {
                for (int dx = 0; dx < 12; dx++) {
                    int x = Math.Max(0, Math.Min(W - 1, cx + dx));
                    int y = Math.Max(0, Math.Min(H - 1, cy + dy));
                    int o = (y * W + x) * 4;
                    if (px[o + 3] > 200) {
                        sumB += px[o]; sumG += px[o + 1]; sumR += px[o + 2];
                        bgSamples++;
                    }
                }
            }
        };
        sampleCorner(0, 0);
        sampleCorner(W - 12, 0);
        sampleCorner(0, H - 12);
        sampleCorner(W - 12, H - 12);

        double bgR = bgSamples > 0 ? (double)sumR / bgSamples : 255.0;
        double bgG = bgSamples > 0 ? (double)sumG / bgSamples : 255.0;
        double bgB = bgSamples > 0 ? (double)sumB / bgSamples : 255.0;

        Func<int, bool> isExteriorBg = (p) => {
            int o = p * 4;
            if (px[o + 3] < 20) return true;
            int b = px[o], g = px[o + 1], r = px[o + 2];
            double dr = r - bgR, dg = g - bgG, db = b - bgB;
            double distSq = dr * dr + dg * dg + db * db;
            if (isCreamCardBg) {
                // Soft peach-tan card floor-shadow strictly outside pot bottom outline (bottom 18% of cell)
                int y = p / W;
                bool isBottomShadow = (y > H * 0.80) && r > 170 && g > 135 && b > 110 && (r - g) >= 14 && (r - b) >= 24 && distSq <= 17000;
                if (protectWhitePetals) {
                    // Strict peach card-paper match (R-B >= 26, B <= 223) so ivory-white Peace Lily spathes stay 100% solid!
                    return isBottomShadow || (distSq <= 1400 && (r - b) >= 24 && b <= 223 && r >= 225 && g >= 205);
                }
                return isBottomShadow || (distSq <= 2150 && r >= 210 && g >= 186 && b >= 160);
            }
            int maxC = Math.Max(r, Math.Max(g, b));
            int minC = Math.Min(r, Math.Min(g, b));
            return distSq <= 1650 && (maxC - minC) <= 24 && r >= 220 && g >= 218 && b >= 215;
        };

        // 1. Exterior BFS flood fill from all 4 edges
        // When protectWhitePetals is true (Peace Lily), first build a 12px ink-barrier around dark outlines
        // (only in upper 78% where white spathes live) so exterior flood-fill CANNOT leak through bright petal tips!
        bool[] barrier = null;
        if (protectWhitePetals) {
            barrier = new bool[W * H];
            int upperLimit = (int)(H * 0.78);
            for (int y = 0; y < upperLimit; y++) {
                for (int x = 0; x < W; x++) {
                    int p = y * W + x;
                    int o = p * 4;
                    int lum = (px[o + 2] * 3 + px[o + 1] * 6 + px[o]) / 10;
                    if (lum < 175) {
                        for (int dy = -12; dy <= 12; dy++) {
                            int ny = y + dy;
                            if (ny < 0 || ny >= upperLimit) continue;
                            for (int dx = -12; dx <= 12; dx++) {
                                int nx = x + dx;
                                if (nx < 0 || nx >= W) continue;
                                barrier[ny * W + nx] = true;
                            }
                        }
                    }
                }
            }
        }

        bool[] bgMask = new bool[W * H];
        var q = new Queue<int>();
        Action<int, int> enq = (x, y) => {
            if (x < 0 || y < 0 || x >= W || y >= H) return;
            int p = y * W + x;
            if (bgMask[p]) return;
            if (barrier != null && barrier[p]) return;
            if (!isExteriorBg(p)) return;
            bgMask[p] = true;
            q.Enqueue(p);
        };
        for (int x = 0; x < W; x++) { enq(x, 0); enq(x, H - 1); }
        for (int y = 0; y < H; y++) { enq(0, y); enq(W - 1, y); }
        while (q.Count > 0) {
            int p = q.Dequeue();
            int x = p % W, y = p / W;
            enq(x + 1, y); enq(x - 1, y); enq(x, y + 1); enq(x, y - 1);
        }

        // If barrier was used, expand bgMask gently 13px outward ONLY through strict warm-peach card paper right up to the dark outline
        if (barrier != null) {
            for (int step = 0; step < 13; step++) {
                bool[] nextGrow = new bool[W * H];
                for (int y = 1; y < H - 1; y++) {
                    for (int x = 1; x < W - 1; x++) {
                        int p = y * W + x;
                        if (bgMask[p]) continue;
                        if (!(bgMask[p - 1] || bgMask[p + 1] || bgMask[p - W] || bgMask[p + W])) continue;
                        int o = p * 4;
                        int b = px[o], g = px[o + 1], r = px[o + 2];
                        int lum = (r * 3 + g * 6 + b) / 10;
                        if (lum >= 188 && (r - b) >= 24 && b <= 224) nextGrow[p] = true;
                    }
                }
                for (int i = 0; i < W * H; i++) if (nextGrow[i]) bgMask[i] = true;
            }
        }

        // 2. Selective enclosed interior-hole keying (teacup handle, monstera slits/fenestrations,
        //    cherry branches, lavender stem gaps, hanging-ivy rope triangles, orchid stem loop, pothos gaps)
        if (keyInteriorHoles) {
            bool[] holeVisited = new bool[W * H];
            Func<int, bool> isInteriorHole = (p) => {
                if (bgMask[p]) return false;
                int o = p * 4;
                int b = px[o], g = px[o + 1], r = px[o + 2];
                double dr = r - bgR, dg = g - bgG, db = b - bgB;
                double distSq = dr * dr + dg * dg + db * db;
                if (isCreamCardBg) {
                    // Warm cream card background trapped inside ropes/stems/vines (never white highlights or tan ceramic!)
                    return distSq <= 1600 && r >= 224 && g >= 200 && b >= 175 && (r - b) >= 18;
                }
                // Pure neutral white trapped inside standalone 1024px renders (teacup handle, monstera holes, branch gaps)
                int maxC = Math.Max(r, Math.Max(g, b));
                int minC = Math.Min(r, Math.Min(g, b));
                return distSq <= 520 && (maxC - minC) <= 10 && r >= 242 && g >= 242 && b >= 241;
            };

            for (int i = 0; i < W * H; i++) {
                if (holeVisited[i] || !isInteriorHole(i)) continue;
                var comp = new List<int>();
                var hq = new Queue<int>();
                holeVisited[i] = true;
                hq.Enqueue(i);
                int minHX = W, maxHX = 0, minHY = H, maxHY = 0;

                while (hq.Count > 0) {
                    int p = hq.Dequeue();
                    comp.Add(p);
                    int x = p % W, y = p / W;
                    if (x < minHX) minHX = x;
                    if (x > maxHX) maxHX = x;
                    if (y < minHY) minHY = y;
                    if (y > maxHY) maxHY = y;
                    int[] nxs = { x + 1, x - 1, x, x };
                    int[] nys = { y, y, y + 1, y - 1 };
                    for (int k = 0; k < 4; k++) {
                        int nx = nxs[k], ny = nys[k];
                        if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
                        int np = ny * W + nx;
                        if (!holeVisited[np] && isInteriorHole(np)) {
                            holeVisited[np] = true;
                            hq.Enqueue(np);
                        }
                    }
                }

                // Check 3px shell outside this component: true background holes sit inside dark espresso ink outlines!
                int inkNear = 0;
                int borderSampled = 0;
                foreach (int p in comp) {
                    int x = p % W, y = p / W;
                    bool isEdge = (x > 0 && !holeVisited[p - 1]) || (x + 1 < W && !holeVisited[p + 1]) ||
                                  (y > 0 && !holeVisited[p - W]) || (y + 1 < H && !holeVisited[p + W]);
                    if (!isEdge) continue;
                    borderSampled++;
                    bool foundDark = false;
                    for (int dy = -3; dy <= 3 && !foundDark; dy++) {
                        for (int dx = -3; dx <= 3 && !foundDark; dx++) {
                            int nx = x + dx, ny = y + dy;
                            if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
                            int np = ny * W + nx;
                            if (bgMask[np] || isInteriorHole(np)) continue;
                            int no = np * 4;
                            int lum = (px[no + 2] * 3 + px[no + 1] * 6 + px[no]) / 10;
                            if (lum < 125) foundDark = true;
                        }
                    }
                    if (foundDark) inkNear++;
                }

                // For cream-card sheets, avoid punching out the cream ceramic pot body itself (only punch holes above pot or small gaps)
                bool keepAsPot = isCreamCardBg && comp.Count > 14000;
                if (!keepAsPot && comp.Count >= 18 && borderSampled > 0 && ((double)inkNear / borderSampled) >= 0.45) {
                    foreach (int p in comp) bgMask[p] = true;
                }
            }
        }

        // Expand bgMask 1px into bright anti-aliased fringe immediately touching newly punched holes
        bool[] fringeGrow = new bool[W * H];
        for (int y = 1; y < H - 1; y++) {
            for (int x = 1; x < W - 1; x++) {
                int p = y * W + x;
                if (bgMask[p]) continue;
                if (!(bgMask[p - 1] || bgMask[p + 1] || bgMask[p - W] || bgMask[p + W])) continue;
                int o = p * 4;
                int b = px[o], g = px[o + 1], r = px[o + 2];
                double dr = r - bgR, dg = g - bgG, db = b - bgB;
                double distSq = dr * dr + dg * dg + db * db;
                if (isCreamCardBg) {
                    if (protectWhitePetals && (r - b) < 16) continue;
                    if (distSq <= 2600 && r >= 200 && g >= 176 && b >= 150) fringeGrow[p] = true;
                } else {
                    if (distSq <= 2400 && r >= 210 && g >= 208 && b >= 205) fringeGrow[p] = true;
                }
            }
        }
        for (int i = 0; i < W * H; i++) {
            if (fringeGrow[i]) bgMask[i] = true;
            if (bgMask[i]) px[i * 4 + 3] = 0;
        }

        // 3. Remove stray disconnected sparkles/dots & stray border bars
        int[] compId = new int[W * H];
        var components = new List<List<int>>();
        int nextComp = 1;
        for (int i = 0; i < W * H; i++) {
            if (px[i * 4 + 3] == 0 || compId[i] != 0) continue;
            var list = new List<int>();
            var cq = new Queue<int>();
            compId[i] = nextComp;
            cq.Enqueue(i);
            while (cq.Count > 0) {
                int cur = cq.Dequeue();
                list.Add(cur);
                int cx = cur % W, cy = cur / W;
                for (int dy = -1; dy <= 1; dy++) {
                    for (int dx = -1; dx <= 1; dx++) {
                        int nx = cx + dx, ny = cy + dy;
                        if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
                        int np = ny * W + nx;
                        if (px[np * 4 + 3] > 0 && compId[np] == 0) {
                            compId[np] = nextComp;
                            cq.Enqueue(np);
                        }
                    }
                }
            }
            components.Add(list);
            nextComp++;
        }
        int largestArea = 0;
        foreach (var c in components) if (c.Count > largestArea) largestArea = c.Count;
        double minRatio = isCreamCardBg ? 0.014 : 0.0022;
        int minKeep = Math.Max(180, (int)(largestArea * minRatio));
        foreach (var c in components) {
            if (c.Count < minKeep) {
                foreach (int p in c) {
                    px[p * 4 + 3] = 0;
                    bgMask[p] = true;
                }
            }
        }

        // 4. TRUE PORTER-DUFF EDGE ALPHA DECONTAMINATION (eliminates 100% of white or peach halos on dark themes!)
        int maxBand = isCreamCardBg ? 4 : 3;
        int[] distFromBg = new int[W * H];
        for (int i = 0; i < W * H; i++) distFromBg[i] = bgMask[i] ? 0 : 99;
        for (int pass = 1; pass <= maxBand + 2; pass++) {
            for (int y = 1; y < H - 1; y++) {
                for (int x = 1; x < W - 1; x++) {
                    int p = y * W + x;
                    if (distFromBg[p] != 99) continue;
                    if (distFromBg[p - 1] == pass - 1 || distFromBg[p + 1] == pass - 1 ||
                        distFromBg[p - W] == pass - 1 || distFromBg[p + W] == pass - 1) {
                        distFromBg[p] = pass;
                    }
                }
            }
        }

        byte[] orig = (byte[])px.Clone();
        int searchRad = isCreamCardBg ? 5 : 4;
        for (int y = searchRad; y < H - searchRad; y++) {
            for (int x = searchRad; x < W - searchRad; x++) {
                int p = y * W + x;
                int d = distFromBg[p];
                if (d < 1 || d > maxBand) continue;

                int o = p * 4;
                double r = orig[o + 2], g = orig[o + 1], b = orig[o];
                double lum = 0.299 * r + 0.587 * g + 0.114 * b;
                double distToBg = Math.Sqrt((r - bgR) * (r - bgR) + (g - bgG) * (g - bgG) + (b - bgB) * (b - bgB));

                bool isBlendedEdge = isCreamCardBg
                    ? (distToBg < 145.0 && lum > 90.0 && (!protectWhitePetals || (r - b) >= 12))
                    : (lum > 110.0 && (Math.Max(orig[o + 2], Math.Max(orig[o + 1], orig[o])) - Math.Min(orig[o + 2], Math.Min(orig[o + 1], orig[o]))) < 45);

                if (isBlendedEdge) {
                    double fR = 58.0, fG = 36.0, fB = 34.0;
                    double bestLum = 999.0;
                    bool foundInk = false;
                    for (int dy = -searchRad; dy <= searchRad; dy++) {
                        for (int dx = -searchRad; dx <= searchRad; dx++) {
                            int np = (y + dy) * W + (x + dx);
                            if (distFromBg[np] >= maxBand + 1 && orig[np * 4 + 3] > 240) {
                                int no = np * 4;
                                double nl = 0.299 * orig[no + 2] + 0.587 * orig[no + 1] + 0.114 * orig[no];
                                if (nl < bestLum) {
                                    bestLum = nl;
                                    fR = orig[no + 2];
                                    fG = orig[no + 1];
                                    fB = orig[no];
                                    foundInk = true;
                                }
                            }
                        }
                    }

                    if (foundInk && bestLum < 155.0) {
                        double den = Math.Sqrt((fR - bgR) * (fR - bgR) + (fG - bgG) * (fG - bgG) + (fB - bgB) * (fB - bgB));
                        double alpha = den > 10.0 ? Math.Max(0.0, Math.Min(1.0, distToBg / den)) : 1.0;
                        if (d == 1) alpha = Math.Pow(alpha, 1.45);
                        else if (d == 2) alpha = Math.Pow(alpha, 1.2);
                        if (alpha < 0.09) {
                            px[o + 3] = 0;
                        } else {
                            px[o + 2] = (byte)Math.Max(0, Math.Min(255, Math.Round(fR)));
                            px[o + 1] = (byte)Math.Max(0, Math.Min(255, Math.Round(fG)));
                            px[o]     = (byte)Math.Max(0, Math.Min(255, Math.Round(fB)));
                            px[o + 3] = (byte)Math.Max(0, Math.Min(255, Math.Round(alpha * 255.0)));
                        }
                    }
                }
            }
        }

        // 5. Tight Bounding Box + Baseline Pinning + Supersampled Area-Averaged Downscale to targetSize x targetSize
        int minX = W, minY = H, maxX = -1, maxY = -1;
        for (int y = 0; y < H; y++) {
            for (int x = 0; x < W; x++) {
                if (px[(y * W + x) * 4 + 3] > 28) {
                    if (x < minX) minX = x;
                    if (x > maxX) maxX = x;
                    if (y < minY) minY = y;
                    if (y > maxY) maxY = y;
                }
            }
        }
        if (maxX < minX || maxY < minY) {
            throw new Exception("Empty plant after matting: " + outPath);
        }

        int cropW = maxX - minX + 1;
        int cropH = maxY - minY + 1;
        int padSide = Math.Max(8, (int)Math.Round(Math.Max(cropW, cropH) * 0.03));
        int padBottom = Math.Max(4, (int)Math.Round(Math.Max(cropW, cropH) * 0.015));
        int fullSide = Math.Max(cropW + padSide * 2, cropH + padSide + padBottom);
        int offsetX = (fullSide - cropW) / 2;
        int offsetY = fullSide - padBottom - cropH;

        byte[] outBytes = new byte[targetSize * targetSize * 4];
        double scale = (double)fullSide / targetSize;

        for (int ty = 0; ty < targetSize; ty++) {
            double sy0 = ty * scale;
            double sy1 = (ty + 1) * scale;
            int iy0 = (int)Math.Floor(sy0);
            int iy1 = Math.Max(iy0 + 1, (int)Math.Ceiling(sy1));

            for (int tx = 0; tx < targetSize; tx++) {
                double sx0 = tx * scale;
                double sx1 = (tx + 1) * scale;
                int ix0 = (int)Math.Floor(sx0);
                int ix1 = Math.Max(ix0 + 1, (int)Math.Ceiling(sx1));

                double sr = 0, sg = 0, sb = 0, sa = 0;
                int cnt = 0;
                for (int sy = iy0; sy < iy1; sy++) {
                    int srcY = minY + (sy - offsetY);
                    for (int sx = ix0; sx < ix1; sx++) {
                        int srcX = minX + (sx - offsetX);
                        cnt++;
                        if (srcX >= minX && srcX <= maxX && srcY >= minY && srcY <= maxY) {
                            int si = (srcY * W + srcX) * 4;
                            double a = px[si + 3] / 255.0;
                            sb += px[si] * a;
                            sg += px[si + 1] * a;
                            sr += px[si + 2] * a;
                            sa += a;
                        }
                    }
                }

                int di = (ty * targetSize + tx) * 4;
                double avgA = cnt > 0 ? sa / cnt : 0.0;
                if (avgA > 0.015 && sa > 0.0001) {
                    outBytes[di]     = (byte)Math.Min(255, Math.Round(sb / sa));
                    outBytes[di + 1] = (byte)Math.Min(255, Math.Round(sg / sa));
                    outBytes[di + 2] = (byte)Math.Min(255, Math.Round(sr / sa));
                    outBytes[di + 3] = (byte)Math.Min(255, Math.Round(avgA * 255.0));
                }
            }
        }

        Directory.CreateDirectory(Path.GetDirectoryName(outPath));
        using (Bitmap outBmp = new Bitmap(targetSize, targetSize, PixelFormat.Format32bppArgb)) {
            var oData = outBmp.LockBits(new Rectangle(0, 0, targetSize, targetSize), ImageLockMode.WriteOnly, PixelFormat.Format32bppArgb);
            Marshal.Copy(outBytes, 0, oData.Scan0, outBytes.Length);
            outBmp.UnlockBits(oData);
            outBmp.Save(outPath, ImageFormat.Png);
        }

        return string.Format("src={0}x{1} crop={2}x{3} -> {4}x{4} (bg={5:F0},{6:F0},{7:F0}, holes={8})",
            W, H, cropW, cropH, targetSize, bgR, bgG, bgB, keyInteriorHoles);
    }

    public static string ProcessStandalone(string srcPath, string outPath, int targetSize, bool keyInteriorHoles) {
        using (Bitmap bmp = new Bitmap(srcPath)) {
            return ProcessPlantBitmap(bmp, outPath, targetSize, keyInteriorHoles, false, false);
        }
    }

    public static string ProcessFromSheet(string sheetPath, int col, int row, string outPath, int targetSize, bool keyInteriorHoles, bool protectWhitePetals, int topInsetPx) {
        using (Bitmap upBmp = ExtractAndUpscaleCell(sheetPath, col, row, 4, 4, 4, topInsetPx)) {
            return ProcessPlantBitmap(upBmp, outPath, targetSize, keyInteriorHoles, true, protectWhitePetals);
        }
    }
}
"@

Add-Type -TypeDefinition $csharp -ReferencedAssemblies System.Drawing

$manifest = Get-Content -Raw -Path $ManifestPath | ConvertFrom-Json
$resolvedOutDir = Join-Path (Get-Location) $OutDir
New-Item -ItemType Directory -Force -Path $resolvedOutDir | Out-Null

foreach ($entry in $manifest) {
    $outFile = Join-Path $resolvedOutDir ($entry.id + ".png")
    $holes = [bool]$entry.keyInteriorHoles
    $protectWhite = [bool]$entry.protectWhitePetals
    $topInset = if ($entry.PSObject.Properties['topInsetPx']) { [int]$entry.topInsetPx } else { 3 }
    if ($entry.mode -eq "sheet") {
        $summary = [StudioPlantMatter]::ProcessFromSheet($entry.src, [int]$entry.col, [int]$entry.row, $outFile, $TargetSize, $holes, $protectWhite, $topInset)
    } else {
        $summary = [StudioPlantMatter]::ProcessStandalone($entry.src, $outFile, $TargetSize, $holes)
    }
    Write-Output "[process-plant-sprites] $($entry.id) ($($entry.mode)): $summary"
}
