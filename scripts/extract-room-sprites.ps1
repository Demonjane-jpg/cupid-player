Add-Type -AssemblyName System.Drawing

$csharp = @"
using System;
using System.Collections.Generic;
using System.Drawing;
using System.Drawing.Imaging;
using System.IO;
using System.Runtime.InteropServices;

public static class SpriteExtractor {
    public static void ExtractSheet(string srcPath, string outDir, int cols, int rows, string[] ids) {
        using (Bitmap bmp = new Bitmap(srcPath)) {
            int W = bmp.Width;
            int H = bmp.Height;
            var rect = new Rectangle(0, 0, W, H);
            var data = bmp.LockBits(rect, ImageLockMode.ReadOnly, PixelFormat.Format32bppArgb);
            byte[] src = new byte[Math.Abs(data.Stride) * H];
            Marshal.Copy(data.Scan0, src, 0, src.Length);
            int stride = data.Stride;
            bmp.UnlockBits(data);

            // Grid spans x: 28..791, y: 253..956 with 8.5px gutters
            double gridLeft = 28.0;
            double gridRight = 791.0;
            double gridTop = 253.0;
            double gridBottom = 956.0;
            double gutterX = 8.5;
            double gutterY = 8.5;
            double cellW = (gridRight - gridLeft - gutterX * (cols - 1)) / cols;
            double cellH = (gridBottom - gridTop - gutterY * (rows - 1)) / rows;

            for (int r = 0; r < rows; r++) {
                for (int c = 0; c < cols; c++) {
                    int idx = r * cols + c;
                    if (idx >= ids.Length || string.IsNullOrEmpty(ids[idx])) continue;
                    string id = ids[idx];

                    int x0 = (int)Math.Round(gridLeft + c * (cellW + gutterX));
                    int x1 = (int)Math.Round(x0 + cellW);
                    int y0 = (int)Math.Round(gridTop + r * (cellH + gutterY));
                    int y1 = (int)Math.Round(y0 + cellH);

                    // Inset strictly inside outer card border
                    int ax0 = Math.Max(0, x0 + 6);
                    int ax1 = Math.Min(W - 1, x1 - 6);
                    int ay0 = Math.Max(0, y0 + 5);

                    // Detect exact top of the rounded label pill at bottom of this card
                    int labelTop = y1 - 38;
                    int pillMinY = y1 - 46;
                    int pillMaxY = y1 - 24;
                    int spanW = ax1 - ax0;
                    for (int y = pillMinY; y <= pillMaxY; y++) {
                        int darkCount = 0;
                        for (int x = ax0 + 12; x <= ax1 - 12; x++) {
                            int o = y * stride + x * 4;
                            int sum = src[o] + src[o + 1] + src[o + 2];
                            if (sum < 540) darkCount++;
                        }
                        if (darkCount > spanW * 0.62) {
                            labelTop = y;
                            break;
                        }
                    }
                    int ay1 = Math.Max(ay0 + 20, labelTop - 2);

                    int cw = ax1 - ax0 + 1;
                    int ch = ay1 - ay0 + 1;
                    byte[] cell = new byte[cw * ch * 4];

                    // Copy cell pixels and sample median-like card background near top-center/edges
                    for (int y = 0; y < ch; y++) {
                        int sy = ay0 + y;
                        for (int x = 0; x < cw; x++) {
                            int sx = ax0 + x;
                            int so = sy * stride + sx * 4;
                            int doff = (y * cw + x) * 4;
                            cell[doff] = src[so];         // B
                            cell[doff + 1] = src[so + 1]; // G
                            cell[doff + 2] = src[so + 2]; // R
                            cell[doff + 3] = 255;         // A
                        }
                    }

                    // Sample bright warm cream card background (typically R~248, G~227, B~203)
                    int bgR = 248, bgG = 227, bgB = 204;
                    long sumR = 0, sumG = 0, sumB = 0;
                    int bgSamples = 0;
                    for (int x = 22; x < cw - 22; x++) {
                        for (int y = 0; y < 5; y++) {
                            int o = (y * cw + x) * 4;
                            int b = cell[o], g = cell[o + 1], rr = cell[o + 2];
                            if (rr > 225 && g > 205 && b > 180) {
                                sumR += rr; sumG += g; sumB += b; bgSamples++;
                            }
                        }
                    }
                    if (bgSamples > 8) {
                        bgR = (int)(sumR / bgSamples);
                        bgG = (int)(sumG / bgSamples);
                        bgB = (int)(sumB / bgSamples);
                    }

                    // Erase the two tiny corner hearts in top-left & top-right of each card
                    for (int y = 0; y < Math.Min(19, ch); y++) {
                        for (int x = 0; x < Math.Min(19, cw); x++) {
                            int oL = (y * cw + x) * 4;
                            cell[oL] = (byte)bgB; cell[oL + 1] = (byte)bgG; cell[oL + 2] = (byte)bgR;
                            int rx = cw - 1 - x;
                            int oR = (y * cw + rx) * 4;
                            cell[oR] = (byte)bgB; cell[oR + 1] = (byte)bgG; cell[oR + 2] = (byte)bgR;
                        }
                    }

                    // Edge-connected BFS flood fill to strip exterior cream card background
                    bool[] visited = new bool[cw * ch];
                    var q = new Queue<int>();
                    Func<int, bool> isBg = (p) => {
                        int o = p * 4;
                        int db = cell[o] - bgB;
                        int dg = cell[o + 1] - bgG;
                        int dr = cell[o + 2] - bgR;
                        int distSq = dr * dr + dg * dg + db * db;
                        // Warm cream card background check
                        return distSq <= 1550 && cell[o + 2] > 212 && cell[o + 1] > 190 && cell[o] > 165;
                    };

                    Action<int, int> enqueue = (x, y) => {
                        if (x < 0 || y < 0 || x >= cw || y >= ch) return;
                        int p = y * cw + x;
                        if (visited[p] || !isBg(p)) return;
                        visited[p] = true;
                        q.Enqueue(p);
                    };

                    for (int x = 0; x < cw; x++) { enqueue(x, 0); enqueue(x, ch - 1); }
                    for (int y = 0; y < ch; y++) { enqueue(0, y); enqueue(cw - 1, y); }

                    while (q.Count > 0) {
                        int p = q.Dequeue();
                        cell[p * 4 + 3] = 0;
                        int x = p % cw;
                        int y = p / cw;
                        enqueue(x + 1, y);
                        enqueue(x - 1, y);
                        enqueue(x, y + 1);
                        enqueue(x, y - 1);
                    }

                    // Strip 1px warm-cream anti-aliased fringe touching transparent pixels
                    bool[] fringe = new bool[cw * ch];
                    for (int y = 1; y < ch - 1; y++) {
                        for (int x = 1; x < cw - 1; x++) {
                            int p = y * cw + x;
                            if (cell[p * 4 + 3] == 0) continue;
                            int b = cell[p * 4], g = cell[p * 4 + 1], rr = cell[p * 4 + 2];
                            int db = b - bgB, dg = g - bgG, dr = rr - bgR;
                            if (dr * dr + dg * dg + db * db <= 2800 && rr > 195 && g > 175 && b > 150) {
                                if (cell[(p - 1) * 4 + 3] == 0 || cell[(p + 1) * 4 + 3] == 0 ||
                                    cell[(p - cw) * 4 + 3] == 0 || cell[(p + cw) * 4 + 3] == 0) {
                                    fringe[p] = true;
                                }
                            }
                        }
                    }
                    for (int i = 0; i < fringe.Length; i++) {
                        if (fringe[i]) cell[i * 4 + 3] = 0;
                    }

                    // Connected components: remove tiny floating sparkle dots (< 110 px) outside main illustration
                    int[] compId = new int[cw * ch];
                    var compPixels = new List<List<int>>();
                    int nextComp = 1;
                    for (int i = 0; i < cw * ch; i++) {
                        if (cell[i * 4 + 3] == 0 || compId[i] != 0) continue;
                        var pixels = new List<int>();
                        var cq = new Queue<int>();
                        compId[i] = nextComp;
                        cq.Enqueue(i);
                        while (cq.Count > 0) {
                            int cur = cq.Dequeue();
                            pixels.Add(cur);
                            int cx = cur % cw;
                            int cy = cur / cw;
                            for (int dy = -1; dy <= 1; dy++) {
                                for (int dx = -1; dx <= 1; dx++) {
                                    int nx = cx + dx, ny = cy + dy;
                                    if (nx < 0 || ny < 0 || nx >= cw || ny >= ch) continue;
                                    int np = ny * cw + nx;
                                    if (cell[np * 4 + 3] > 0 && compId[np] == 0) {
                                        compId[np] = nextComp;
                                        cq.Enqueue(np);
                                    }
                                }
                            }
                        }
                        compPixels.Add(pixels);
                        nextComp++;
                    }

                    int maxArea = 0;
                    foreach (var list in compPixels) if (list.Count > maxArea) maxArea = list.Count;
                    int minKeepArea = Math.Max(95, (int)(maxArea * 0.025));
                    foreach (var list in compPixels) {
                        if (list.Count < minKeepArea) {
                            foreach (int p in list) cell[p * 4 + 3] = 0;
                        }
                    }

                    // Tight auto-crop with 4px transparent margin
                    int minX = cw, minY = ch, maxX = -1, maxY = -1;
                    for (int y = 0; y < ch; y++) {
                        for (int x = 0; x < cw; x++) {
                            if (cell[(y * cw + x) * 4 + 3] > 0) {
                                if (x < minX) minX = x;
                                if (x > maxX) maxX = x;
                                if (y < minY) minY = y;
                                if (y > maxY) maxY = y;
                            }
                        }
                    }
                    if (maxX < minX || maxY < minY) continue;

                    int pad = 4;
                    int outW = (maxX - minX + 1) + pad * 2;
                    int outH = (maxY - minY + 1) + pad * 2;
                    using (Bitmap outBmp = new Bitmap(outW, outH, PixelFormat.Format32bppArgb)) {
                        var oData = outBmp.LockBits(new Rectangle(0, 0, outW, outH), ImageLockMode.WriteOnly, PixelFormat.Format32bppArgb);
                        byte[] outBytes = new byte[Math.Abs(oData.Stride) * outH];
                        for (int y = 0; y <= maxY - minY; y++) {
                            for (int x = 0; x <= maxX - minX; x++) {
                                int so = ((minY + y) * cw + (minX + x)) * 4;
                                int doff = (y + pad) * oData.Stride + (x + pad) * 4;
                                outBytes[doff] = cell[so];
                                outBytes[doff + 1] = cell[so + 1];
                                outBytes[doff + 2] = cell[so + 2];
                                outBytes[doff + 3] = cell[so + 3];
                            }
                        }
                        Marshal.Copy(outBytes, 0, oData.Scan0, outBytes.Length);
                        outBmp.UnlockBits(oData);
                        outBmp.Save(Path.Combine(outDir, id + ".png"), ImageFormat.Png);
                    }
                }
            }
        }
    }
}
"@

Add-Type -TypeDefinition $csharp -ReferencedAssemblies System.Drawing

$base = 'C:\Users\user\.gemini\antigravity\brain\0ed57a60-ef0d-41c9-b96c-f4943c02a69f\.user_uploaded\'
$outDir = Join-Path (Get-Location) 'public\room-sprites'
New-Item -ItemType Directory -Force -Path $outDir | Out-Null

# 1. Plants (4x4 = 16)
[SpriteExtractor]::ExtractSheet($base + 'media_1795515943606_6a901fd5.jpg', $outDir, 4, 4, @(
  'tulips','roses','sunflowers','lavender',
  'cherry-blossoms','monstera','snake-plant','bonsai-tree',
  'cactus','succulents','hanging-ivy','pothos',
  'peace-lily','orchid','venus-flytrap','mushroom-terrarium'
))

# 2. More Room Decor (4x4 = 16)
[SpriteExtractor]::ExtractSheet($base + 'media_1795515943611_9a106e0a.jpg', $outDir, 4, 4, @(
  'dreamcatcher','music-box','seasonal-decor','mini-christmas-tree',
  'jack-o-lantern','custom-pride-flag','personalized-frame','window-curtains',
  'wall-shelf-display','star-garland','plush-floor-cushion','hanging-moon-mobile',
  'butterfly-wall-art','tiny-desk-lamp','ribbon-mirror','cozy-rug'
))

# 3. Animal Companions (5x4 = 20)
[SpriteExtractor]::ExtractSheet($base + 'media_1795515943619_951db832.jpg', $outDir, 5, 4, @(
  'black-cat','orange-tabby-cat','calico-cat','white-cat','puppy',
  'bunny','fox','frog','hamster','guinea-pig',
  'ferret','axolotl','turtle','goldfish-aquarium','gecko',
  'owl','crow','bat','duck','raccoon'
))

# 4. Room Accents (5x4 = 20)
[SpriteExtractor]::ExtractSheet($base + 'media_1795515943623_cd379e97.jpg', $outDir, 5, 4, @(
  'scented-candles','lava-lamp','moon-lamp','himalayan-salt-lamp','fairy-lights',
  'crystal-collection','tarot-cards','incense-burner','hourglass','potion-bottles',
  'stack-of-books','framed-photographs','framed-artwork','vinyl-collection','coffee-mug',
  'teacup','mini-fountain','vintage-telephone','film-camera','decorative-skull'
))

# 5. More Companions & Figurines (5x4 = 20)
[SpriteExtractor]::ExtractSheet($base + 'media_1795515943632_4e576474.jpg', $outDir, 5, 4, @(
  'possum','capybara','red-panda','mini-dragon','greek-goddess',
  'greek-marble-bust','angel-figurine','cupid-figurine','skeleton-figurine','teddy-bear',
  'bunny-plushie','anime-figurine','mini-ghost','mushroom-figurine','dinosaur-figurine',
  'crystal-dragon','porcelain-doll','snow-globe','rubber-duck','mini-robot'
))

# 6. Music Player Styles (5x4 = 20)
[SpriteExtractor]::ExtractSheet($base + 'media_1795515943637_6f2e3b8c.jpg', $outDir, 5, 4, @(
  'vintage-vinyl','modern-turntable','retro-boombox','cassette-player','walkman',
  'portable-cd','retro-jukebox','vintage-radio','retro-tv','ipod-classic',
  'retro-stereo-system','reel-to-reel','gramophone','retro-alarm-clock','bluetooth-speaker',
  'wooden-music-box-player','retro-arcade','retro-computer','cyberpunk-player','y2k-player'
))

$count = (Get-ChildItem $outDir -Filter '*.png').Count
Write-Output "[extract-room-sprites] Extracted $count transparent PNG sprites to public/room-sprites!"
