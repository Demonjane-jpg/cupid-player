param(
    [Parameter(Mandatory = $true)]
    [string]$ManifestPath,
    [string]$OutDir = "src\renderer\assets\animals",
    [int]$TargetSize = 512
)

Add-Type -AssemblyName System.Drawing

$csharp = @"
using System;
using System.Collections.Generic;
using System.Drawing;
using System.Drawing.Imaging;
using System.IO;
using System.Runtime.InteropServices;

public static class StudioAnimalMatterV2 {
    private static Bitmap ExtractSourceRegion(string srcPath, string mode, int col, int row) {
        using (Bitmap bmp = new Bitmap(srcPath)) {
            int W = bmp.Width;
            int H = bmp.Height;

            if (mode == "solo") {
                Bitmap copy = new Bitmap(W, H, PixelFormat.Format32bppArgb);
                using (Graphics g = Graphics.FromImage(copy)) {
                    g.DrawImage(bmp, 0, 0, W, H);
                }
                return copy;
            }

            // 2x2 lossless quadrant extraction with smart ink-gap divider search so no ear/tail gets clipped!
            int midX = W / 2;
            int midY = H / 2;

            // Search +/- 6% around W/2 for the cleanest pure-white vertical seam
            int bestSplitX = midX;
            int bestScoreX = int.MaxValue;
            int sx0 = Math.Max(10, midX - (int)(W * 0.06));
            int sx1 = Math.Min(W - 10, midX + (int)(W * 0.06));
            for (int x = sx0; x <= sx1; x++) {
                int nonWhite = 0;
                for (int y = 4; y < H - 4; y += 2) {
                    Color c = bmp.GetPixel(x, y);
                    if (c.R < 238 || c.G < 238 || c.B < 238) nonWhite++;
                }
                int penalty = nonWhite * 100 + Math.Abs(x - midX);
                if (penalty < bestScoreX) { bestScoreX = penalty; bestSplitX = x; }
            }

            // Search +/- 6% around H/2 for the cleanest pure-white horizontal seam
            int bestSplitY = midY;
            int bestScoreY = int.MaxValue;
            int sy0 = Math.Max(10, midY - (int)(H * 0.06));
            int sy1 = Math.Min(H - 10, midY + (int)(H * 0.06));
            for (int y = sy0; y <= sy1; y++) {
                int nonWhite = 0;
                for (int x = 4; x < W - 4; x += 2) {
                    Color c = bmp.GetPixel(x, y);
                    if (c.R < 238 || c.G < 238 || c.B < 238) nonWhite++;
                }
                int penalty = nonWhite * 100 + Math.Abs(y - midY);
                if (penalty < bestScoreY) { bestScoreY = penalty; bestSplitY = y; }
            }

            int rx0 = col == 0 ? 0 : bestSplitX;
            int rx1 = col == 0 ? bestSplitX : W;
            int ry0 = row == 0 ? 0 : bestSplitY;
            int ry1 = row == 0 ? bestSplitY : H;
            int cw = rx1 - rx0;
            int ch = ry1 - ry0;

            int pad = 12;
            Bitmap qBmp = new Bitmap(cw + pad * 2, ch + pad * 2, PixelFormat.Format32bppArgb);
            using (Graphics g = Graphics.FromImage(qBmp)) {
                g.Clear(Color.White);
                g.DrawImage(bmp, new Rectangle(pad, pad, cw, ch), new Rectangle(rx0, ry0, cw, ch), GraphicsUnit.Pixel);
            }
            return qBmp;
        }
    }

    public static string ProcessSprite(
        string srcPath,
        string mode,
        int col,
        int row,
        string outPath,
        int targetSize,
        bool pinTop,
        bool keyInteriorHoles,
        bool aggressiveHoleKey
    ) {
        using (Bitmap bmp = ExtractSourceRegion(srcPath, mode, col, row)) {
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

            // Sample studio backdrop from all 4 padded corners (pure #FFFFFF neutral white)
            long sumR = 0, sumG = 0, sumB = 0;
            int bgSamples = 0;
            Action<int, int> sampleCorner = (cx, cy) => {
                for (int dy = 0; dy < 8; dy++) {
                    for (int dx = 0; dx < 8; dx++) {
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
            sampleCorner(W - 8, 0);
            sampleCorner(0, H - 8);
            sampleCorner(W - 8, H - 8);

            double bgR = bgSamples > 0 ? (double)sumR / bgSamples : 255.0;
            double bgG = bgSamples > 0 ? (double)sumG / bgSamples : 255.0;
            double bgB = bgSamples > 0 ? (double)sumB / bgSamples : 255.0;

            // 1. Exterior BFS flood fill right up to the dark espresso outer ink outline!
            // Also sweeps any soft neutral light-grey floor shadow strictly outside the dark outline.
            Func<int, bool> isExteriorBg = (p) => {
                int o = p * 4;
                if (px[o + 3] < 20) return true;
                int b = px[o], g = px[o + 1], r = px[o + 2];
                double dr = r - bgR, dg = g - bgG, db = b - bgB;
                double distSq = dr * dr + dg * dg + db * db;
                int maxC = Math.Max(r, Math.Max(g, b));
                int minC = Math.Min(r, Math.Min(g, b));
                int chroma = maxC - minC;
                // Pure studio white + soft anti-aliased neutral near-white backdrop
                if (distSq <= 2400 && chroma <= 24 && r >= 216 && g >= 214 && b >= 210) return true;
                // Soft neutral floor drop-shadow outside the bottom dark outline (bottom 22% of frame)
                int y = p / W;
                if (y >= (int)(H * 0.78) && chroma <= 26 && r >= 180 && g >= 174 && b >= 168 && distSq <= 16500) return true;
                return false;
            };

            bool[] bgMask = new bool[W * H];
            var q = new Queue<int>();
            Action<int, int> enq = (x, y) => {
                if (x < 0 || y < 0 || x >= W || y >= H) return;
                int p = y * W + x;
                if (bgMask[p]) return;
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

            // 2. Selective Enclosed Interior-Hole Keying for companions with enclosed gaps
            //    (crow legs, possum tail loop, bat claws/twigs, axolotl gills, gecko/owl twigs, dragon wings/crystals).
            //    Warm ivory/cream fur (R - B >= 12) and goldfish bowl glass stay 100% solid!
            if (keyInteriorHoles) {
                bool[] holeVisited = new bool[W * H];
                int chromaMax = aggressiveHoleKey ? 16 : 11;
                int minChannel = aggressiveHoleKey ? 232 : 240;
                double maxHoleDistSq = aggressiveHoleKey ? 1400 : 620;

                Func<int, bool> isInteriorHole = (p) => {
                    if (bgMask[p]) return false;
                    int o = p * 4;
                    int b = px[o], g = px[o + 1], r = px[o + 2];
                    int maxC = Math.Max(r, Math.Max(g, b));
                    int minC = Math.Min(r, Math.Min(g, b));
                    if ((maxC - minC) > chromaMax) return false;
                    if (r < minChannel || g < minChannel || b < minChannel) return false;
                    double dr = r - bgR, dg = g - bgG, db = b - bgB;
                    return (dr * dr + dg * dg + db * db) <= maxHoleDistSq;
                };

                for (int i = 0; i < W * H; i++) {
                    if (holeVisited[i] || !isInteriorHole(i)) continue;
                    var comp = new List<int>();
                    var hq = new Queue<int>();
                    holeVisited[i] = true;
                    hq.Enqueue(i);
                    while (hq.Count > 0) {
                        int p = hq.Dequeue();
                        comp.Add(p);
                        int x = p % W, y = p / W;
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

                    // Verify majority of hole boundary touches dark espresso ink outline (not bright cream fur!)
                    int inkNear = 0, borderSampled = 0;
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
                                if (lum < 128) foundDark = true;
                            }
                        }
                        if (foundDark) inkNear++;
                    }

                    if (comp.Count >= 14 && comp.Count < (W * H) / 4 && borderSampled > 0 && ((double)inkNear / borderSampled) >= 0.42) {
                        foreach (int p in comp) bgMask[p] = true;
                    }
                }
            }

            // Expand bgMask into any pale bright white/grey anti-aliased fringe or soft outer glow directly touching cleared pixels
            // Stops cleanly at every dark espresso ink outline (lum ~45)!
            for (int pass = 0; pass < 7; pass++) {
                bool[] fringeGrow = new bool[W * H];
                for (int y = 1; y < H - 1; y++) {
                    for (int x = 1; x < W - 1; x++) {
                        int p = y * W + x;
                        if (bgMask[p]) continue;
                        if (!(bgMask[p - 1] || bgMask[p + 1] || bgMask[p - W] || bgMask[p + W])) continue;
                        int o = p * 4;
                        int b = px[o], g = px[o + 1], r = px[o + 2];
                        int maxC = Math.Max(r, Math.Max(g, b));
                        int minC = Math.Min(r, Math.Min(g, b));
                        int lum = (r * 3 + g * 6 + b) / 10;
                        bool isNeutralHalo = pass < 2 && lum >= 190 && (maxC - minC) <= 28;
                        bool isSoftOuterGlow = lum >= 220 && (maxC - minC) <= 68;
                        if (isNeutralHalo || isSoftOuterGlow) fringeGrow[p] = true;
                    }
                }
                for (int i = 0; i < W * H; i++) {
                    if (fringeGrow[i]) bgMask[i] = true;
                }
            }
            for (int i = 0; i < W * H; i++) {
                if (bgMask[i]) px[i * 4 + 3] = 0;
            }

            // 3. Remove stray disconnected specks / sparkles / floating marks outside the main companion
            int[] compId = new int[W * H];
            var compSizes = new List<int>();
            int nextComp = 1;
            int largestComp = 0;
            int largestSize = 0;

            for (int i = 0; i < W * H; i++) {
                if (bgMask[i] || compId[i] != 0) continue;
                int cid = nextComp++;
                int sz = 0;
                var cq = new Queue<int>();
                compId[i] = cid;
                cq.Enqueue(i);
                while (cq.Count > 0) {
                    int p = cq.Dequeue();
                    sz++;
                    int x = p % W, y = p / W;
                    for (int dy = -1; dy <= 1; dy++) {
                        int ny = y + dy;
                        if (ny < 0 || ny >= H) continue;
                        for (int dx = -1; dx <= 1; dx++) {
                            if (dx == 0 && dy == 0) continue;
                            int nx = x + dx;
                            if (nx < 0 || nx >= W) continue;
                            int np = ny * W + nx;
                            if (!bgMask[np] && compId[np] == 0) {
                                compId[np] = cid;
                                cq.Enqueue(np);
                            }
                        }
                    }
                }
                compSizes.Add(sz);
                if (sz > largestSize) { largestSize = sz; largestComp = cid; }
            }

            // Keep main companion plus any substantial nearby component (e.g. dangling bat moon charm)
            int minXMain = W, maxXMain = 0, minYMain = H, maxYMain = 0;
            for (int y = 0; y < H; y++) {
                for (int x = 0; x < W; x++) {
                    if (compId[y * W + x] == largestComp) {
                        if (x < minXMain) minXMain = x;
                        if (x > maxXMain) maxXMain = x;
                        if (y < minYMain) minYMain = y;
                        if (y > maxYMain) maxYMain = y;
                    }
                }
            }

            // Keep whole secondary components that are substantial and nearby (e.g. angel halo, goddess olive sprigs, bat moon charm)
            bool[] keepComp = new bool[nextComp];
            keepComp[largestComp] = true;
            for (int i = 0; i < W * H; i++) {
                int cid = compId[i];
                if (cid == 0 || keepComp[cid]) continue;
                int sz = compSizes[cid - 1];
                if (sz < 140) continue;
                int x = i % W, y = i / W;
                if (x >= minXMain - 70 && x <= maxXMain + 70 && y >= minYMain - 75 && y <= maxYMain + 25) {
                    keepComp[cid] = true;
                }
            }
            for (int i = 0; i < W * H; i++) {
                int cid = compId[i];
                if (cid == 0 || keepComp[cid]) continue;
                bgMask[i] = true;
                px[i * 4 + 3] = 0;
            }

            // 4. Compute distance-to-transparent (1..4px) & apply Porter-Duff #FFFFFF un-premultiplication
            //    so EVERY dark-espresso ink edge is silky smooth with ZERO white halo on Dark Midnight Lavender!
            int[] dist = new int[W * H];
            for (int i = 0; i < W * H; i++) dist[i] = bgMask[i] ? 0 : 99;
            for (int d = 1; d <= 4; d++) {
                for (int y = 1; y < H - 1; y++) {
                    for (int x = 1; x < W - 1; x++) {
                        int p = y * W + x;
                        if (dist[p] != 99) continue;
                        if (dist[p - 1] == d - 1 || dist[p + 1] == d - 1 || dist[p - W] == d - 1 || dist[p + W] == d - 1) {
                            dist[p] = d;
                        }
                    }
                }
            }

            byte[] cleanPx = (byte[])px.Clone();
            double bgLum = (bgR * 0.299 + bgG * 0.587 + bgB * 0.114);

            for (int y = 1; y < H - 1; y++) {
                for (int x = 1; x < W - 1; x++) {
                    int p = y * W + x;
                    int d = dist[p];
                    if (d < 1 || d > 3) continue;
                    int o = p * 4;
                    double b = px[o], g = px[o + 1], r = px[o + 2];
                    double curLum = r * 0.299 + g * 0.587 + b * 0.114;

                    // Sample nearest solid interior ink/body color (dist >= 3, preferring dark ink outline!)
                    double fR = 0, fG = 0, fB = 0, fW = 0;
                    for (int dy = -3; dy <= 3; dy++) {
                        int ny = y + dy;
                        if (ny < 0 || ny >= H) continue;
                        for (int dx = -3; dx <= 3; dx++) {
                            int nx = x + dx;
                            if (nx < 0 || nx >= W) continue;
                            int np = ny * W + nx;
                            if (dist[np] >= 3) {
                                int no = np * 4;
                                double nl = px[no + 2] * 0.299 + px[no + 1] * 0.587 + px[no] * 0.114;
                                // Strongly weight dark espresso outline neighbors so white fringe snaps cleanly into ink
                                double w = (nl < 125 ? 4.5 : 1.0) / (dx * dx + dy * dy + 0.5);
                                fB += px[no] * w; fG += px[no + 1] * w; fR += px[no + 2] * w; fW += w;
                            }
                        }
                    }
                    if (fW < 0.01) continue;
                    fR /= fW; fG /= fW; fB /= fW;
                    double fgLum = fR * 0.299 + fG * 0.587 + fB * 0.114;

                    // If this boundary pixel is brighter than the dark ink interior, solve true alpha & strip #FFFFFF!
                    if (curLum > fgLum + 12.0 && bgLum > fgLum + 20.0) {
                        double alpha = (bgLum - curLum) / (bgLum - fgLum);
                        alpha = Math.Max(0.0, Math.Min(1.0, alpha));
                        if (d == 1) alpha *= 0.82; // crisp anti-halo edge taper on outermost pixel
                        if (alpha < 0.10) {
                            cleanPx[o + 3] = 0;
                        } else {
                            // Un-premultiply color cleanly toward dark interior outline pigment
                            double ur = Math.Max(0, Math.Min(255, (r - (1.0 - alpha) * bgR) / alpha));
                            double ug = Math.Max(0, Math.Min(255, (g - (1.0 - alpha) * bgG) / alpha));
                            double ub = Math.Max(0, Math.Min(255, (b - (1.0 - alpha) * bgB) / alpha));
                            double blend = d == 1 ? 0.65 : 0.35;
                            cleanPx[o]     = (byte)Math.Round(ub * (1 - blend) + fB * blend);
                            cleanPx[o + 1] = (byte)Math.Round(ug * (1 - blend) + fG * blend);
                            cleanPx[o + 2] = (byte)Math.Round(ur * (1 - blend) + fR * blend);
                            cleanPx[o + 3] = (byte)Math.Round(alpha * 255.0);
                        }
                    }
                }
            }
            px = cleanPx;

            // 5. Tight alpha bounding box + baseline/top pinning + clean area-average resize to targetSize x targetSize
            int minX = W, maxX = -1, minY = H, maxY = -1;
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
                throw new Exception("Empty animal after matting: " + outPath);
            }

            int cropW = maxX - minX + 1;
            int cropH = maxY - minY + 1;
            int padSide = Math.Max(8, (int)Math.Round(Math.Max(cropW, cropH) * 0.03));
            int padEdge = Math.Max(4, (int)Math.Round(Math.Max(cropW, cropH) * 0.015));
            int fullSide = Math.Max(cropW + padSide * 2, cropH + padSide + padEdge);
            int offsetX = (fullSide - cropW) / 2;
            int offsetY = pinTop ? padEdge : (fullSide - padEdge - cropH);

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

            return string.Format("mode={0} src={1}x{2} crop={3}x{4} -> {5}x{5} (bg={6:F0},{7:F0},{8:F0})",
                mode, W, H, cropW, cropH, targetSize, bgR, bgG, bgB);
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
    $mode = if ($entry.PSObject.Properties['mode']) { [string]$entry.mode } else { "quadrant" }
    $col = if ($entry.PSObject.Properties['col']) { [int]$entry.col } else { 0 }
    $row = if ($entry.PSObject.Properties['row']) { [int]$entry.row } else { 0 }
    $pinTop = [bool]$entry.pinTop
    $holes = if ($entry.PSObject.Properties['keyInteriorHoles']) { [bool]$entry.keyInteriorHoles } else { $true }
    $aggr = if ($entry.PSObject.Properties['aggressiveHoleKey']) { [bool]$entry.aggressiveHoleKey } else { $false }
    $summary = [StudioAnimalMatterV2]::ProcessSprite(
        $entry.src,
        $mode,
        $col,
        $row,
        $outFile,
        $TargetSize,
        $pinTop,
        $holes,
        $aggr
    )
    Write-Output "[process-animal-sprites] $($entry.id): $summary"
}
