param(
    [string]$SrcPath = "src\renderer\assets\animals\goldfish-aquarium.png",
    [string]$OutDir = "src\renderer\assets\animals",
    [string]$AuditPath = "C:\Users\user\.gemini\antigravity\brain\0ed57a60-ef0d-41c9-b96c-f4943c02a69f\scratch\aquarium_layers_audit.png"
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

public static class AquariumLayerSplitter {
    private static byte[] LoadRgba(string path, out int W, out int H) {
        using (Bitmap bmp = new Bitmap(path)) {
            W = bmp.Width;
            H = bmp.Height;
            var data = bmp.LockBits(new Rectangle(0, 0, W, H), ImageLockMode.ReadOnly, PixelFormat.Format32bppArgb);
            byte[] raw = new byte[Math.Abs(data.Stride) * H];
            Marshal.Copy(data.Scan0, raw, 0, raw.Length);
            bmp.UnlockBits(data);
            byte[] px = new byte[W * H * 4];
            for (int y = 0; y < H; y++) Buffer.BlockCopy(raw, y * data.Stride, px, y * W * 4, W * 4);
            return px;
        }
    }

    private static void SaveRgba(byte[] px, int W, int H, string outPath) {
        Directory.CreateDirectory(Path.GetDirectoryName(outPath));
        using (Bitmap bmp = new Bitmap(W, H, PixelFormat.Format32bppArgb)) {
            var data = bmp.LockBits(new Rectangle(0, 0, W, H), ImageLockMode.WriteOnly, PixelFormat.Format32bppArgb);
            Marshal.Copy(px, 0, data.Scan0, px.Length);
            bmp.UnlockBits(data);
            bmp.Save(outPath, ImageFormat.Png);
        }
    }

    private static bool IsPureBlueWater(byte[] px, int p) {
        int o = p * 4;
        if (px[o + 3] < 40) return false;
        int b = px[o], g = px[o + 1], r = px[o + 2];
        // Clean sky-blue water only (excludes bright white glass reflection arc!)
        return b >= r + 18 && b >= 165 && g >= 145 && r <= 212;
    }

    private static bool IsWaterPixel(byte[] px, int p) {
        int o = p * 4;
        if (px[o + 3] < 40) return false;
        int b = px[o], g = px[o + 1], r = px[o + 2];
        // Sky-blue aquarium water OR soft glass highlight inside water (cool blue-cyan tint)
        return (b >= r + 14 && b >= 165 && g >= 145) || (b >= 225 && g >= 220 && r >= 205 && b >= r + 4);
    }

    private static byte[] ExtractComponentClean(byte[] src, int W, int H, bool[] mask) {
        byte[] outPx = new byte[W * H * 4];
        // Compute 1..2px distance from mask exterior for smooth blue-water edge decontamination
        int[] dist = new int[W * H];
        for (int i = 0; i < W * H; i++) dist[i] = mask[i] ? 99 : 0;
        for (int d = 1; d <= 3; d++) {
            for (int y = 1; y < H - 1; y++) {
                for (int x = 1; x < W - 1; x++) {
                    int p = y * W + x;
                    if (dist[p] != 99) continue;
                    if (dist[p - 1] == d - 1 || dist[p + 1] == d - 1 || dist[p - W] == d - 1 || dist[p + W] == d - 1) dist[p] = d;
                }
            }
        }

        for (int y = 0; y < H; y++) {
            for (int x = 0; x < W; x++) {
                int p = y * W + x;
                if (!mask[p]) continue;
                int o = p * 4;
                byte b = src[o], g = src[o + 1], r = src[o + 2], a = src[o + 3];
                if (dist[p] == 1) {
                    // Decontaminate slight sky-blue water fringe into dark espresso ink outline
                    double lum = r * 0.299 + g * 0.587 + b * 0.114;
                    if (b > r + 10 && lum > 110) {
                        double alpha = Math.Max(0.15, Math.Min(1.0, (215.0 - lum) / 135.0));
                        outPx[o] = 36; outPx[o + 1] = 36; outPx[o + 2] = 58;
                        outPx[o + 3] = (byte)Math.Round(alpha * 255.0);
                        continue;
                    }
                }
                outPx[o] = b; outPx[o + 1] = g; outPx[o + 2] = r; outPx[o + 3] = a;
            }
        }
        return outPx;
    }

    public static string Split(string srcPath, string outDir, string auditPath) {
        int W, H;
        byte[] src = LoadRgba(srcPath, out W, out H);

        Func<int, bool> isGreenLeaf = (p) => {
            int o = p * 4;
            if (src[o + 3] < 40) return false;
            int b = src[o], g = src[o + 1], r = src[o + 2];
            // Olive/sage/emerald leaf pixels strictly excluding pale white glass speculars!
            if (r >= 205 && g >= 205 && b >= 185) return false;
            return (g >= b + 16 && g >= r - 10 && r < 205 && b < 160) ||
                   (g >= b + 10 && g > r + 4 && g >= 85 && b < 175);
        };

        // 1. EXTRACT GOLDFISH (inside ROI x=172..372, y=212..368):
        //    Flood-fill water + any stray green plant pixels from the ROI border so ONLY the orange goldfish is enclosed!
        bool[] fishWater = new bool[W * H];
        int fx0 = 172, fx1 = 372, fy0 = 212, fy1 = 368;
        var q = new Queue<int>();
        Action<int, int> enqFish = (x, y) => {
            if (x < fx0 || x > fx1 || y < fy0 || y > fy1) return;
            int p = y * W + x;
            if (fishWater[p]) return;
            if (!(IsWaterPixel(src, p) || isGreenLeaf(p))) return;
            fishWater[p] = true;
            q.Enqueue(p);
        };
        for (int x = fx0; x <= fx1; x++) { enqFish(x, fy0); enqFish(x, fy1); }
        for (int y = fy0; y <= fy1; y++) { enqFish(fx0, y); enqFish(fx1, y); }
        while (q.Count > 0) {
            int p = q.Dequeue();
            int x = p % W, y = p / W;
            enqFish(x + 1, y); enqFish(x - 1, y); enqFish(x, y + 1); enqFish(x, y - 1);
        }

        // Largest non-water connected component inside fish ROI = the goldfish!
        bool[] fishMask = new bool[W * H];
        int[] fComp = new int[W * H];
        int bestFId = 0, bestFSize = 0, curId = 1;
        for (int y = fy0; y <= fy1; y++) {
            for (int x = fx0; x <= fx1; x++) {
                int p = y * W + x;
                if (fishWater[p] || fComp[p] != 0) continue;
                int id = curId++, sz = 0;
                var cq = new Queue<int>();
                fComp[p] = id; cq.Enqueue(p);
                while (cq.Count > 0) {
                    int cp = cq.Dequeue(); sz++;
                    int cx = cp % W, cy = cp / W;
                    int[] nxs = { cx + 1, cx - 1, cx, cx };
                    int[] nys = { cy, cy, cy + 1, cy - 1 };
                    for (int k = 0; k < 4; k++) {
                        int nx = nxs[k], ny = nys[k];
                        if (nx < fx0 || nx > fx1 || ny < fy0 || ny > fy1) continue;
                        int np = ny * W + nx;
                        if (!fishWater[np] && fComp[np] == 0) { fComp[np] = id; cq.Enqueue(np); }
                    }
                }
                if (sz > bestFSize) { bestFSize = sz; bestFId = id; }
            }
        }
        int fMinX = W, fMaxX = 0, fMinY = H, fMaxY = 0;
        for (int y = fy0; y <= fy1; y++) {
            for (int x = fx0; x <= fx1; x++) {
                int p = y * W + x;
                if (fComp[p] == bestFId) {
                    // Exclude the far bottom-right tip if it belongs to the right-side plant frond (x > 356 && y > 325)
                    if (x > 356 && y > 328) continue;
                    fishMask[p] = true;
                    if (x < fMinX) fMinX = x; if (x > fMaxX) fMaxX = x;
                    if (y < fMinY) fMinY = y; if (y > fMaxY) fMaxY = y;
                }
            }
        }

        // 2. EXTRACT LEFT & RIGHT AQUARIUM PLANTS (green fronds + attached espresso outline strictly above pebble tops)

        Func<int, int, int, int, bool[]> extractPlant = (px0, px1, py0, py1) => {
            bool[] pMask = new bool[W * H];
            for (int y = py0; y <= py1; y++) {
                for (int x = px0; x <= px1; x++) {
                    int p = y * W + x;
                    if (isGreenLeaf(p)) pMask[p] = true;
                }
            }
            // Grow 4px into directly adjacent dark espresso ink outlines (strictly staying inside ROI & not into pebbles/bowl border)
            for (int step = 0; step < 5; step++) {
                bool[] grow = new bool[W * H];
                for (int y = py0; y <= py1; y++) {
                    for (int x = px0; x <= px1; x++) {
                        int p = y * W + x;
                        if (pMask[p] || IsWaterPixel(src, p)) continue;
                        if (!(pMask[p - 1] || pMask[p + 1] || pMask[p - W] || pMask[p + W])) continue;
                        int o = p * 4;
                        int b = src[o], g = src[o + 1], r = src[o + 2];
                        int lum = (r * 3 + g * 6 + b) / 10;
                        // Dark ink outline or crisp olive leaf anti-aliasing (never pale glass highlight or tan pebbles)
                        bool isPebbleTan = (r > g + 16 && lum > 115 && y > 362);
                        bool isPaleGlass = (lum > 188 && g < b + 14);
                        if (!isPebbleTan && !isPaleGlass && (lum < 148 || g >= b + 10)) grow[p] = true;
                    }
                }
                for (int i = 0; i < W * H; i++) if (grow[i]) pMask[i] = true;
            }
            // Keep only substantial plant components (remove stray noise)
            int[] cid = new int[W * H];
            var sizes = new List<int>();
            int nc = 1;
            for (int y = py0; y <= py1; y++) {
                for (int x = px0; x <= px1; x++) {
                    int p = y * W + x;
                    if (!pMask[p] || cid[p] != 0) continue;
                    int id = nc++, sz = 0;
                    var cq = new Queue<int>();
                    cid[p] = id; cq.Enqueue(p);
                    while (cq.Count > 0) {
                        int cp = cq.Dequeue(); sz++;
                        int cx = cp % W, cy = cp / W;
                        for (int dy = -1; dy <= 1; dy++) for (int dx = -1; dx <= 1; dx++) {
                            if (dx == 0 && dy == 0) continue;
                            int nx = cx + dx, ny = cy + dy;
                            if (nx < px0 || nx > px1 || ny < py0 || ny > py1) continue;
                            int np = ny * W + nx;
                            if (pMask[np] && cid[np] == 0) { cid[np] = id; cq.Enqueue(np); }
                        }
                    }
                    sizes.Add(sz);
                }
            }
            for (int i = 0; i < W * H; i++) {
                if (cid[i] > 0 && sizes[cid[i] - 1] < 40) pMask[i] = false;
            }
            return pMask;
        };

        // Left plant ROI avoids outer left glass rim; Right plant ROI avoids outer right glass rim
        bool[] leftPlantMask  = extractPlant(68, 188, 212, 384);
        bool[] rightPlantMask = extractPlant(345, 446, 208, 382);

        // 3. BUILD CLEAN EMPTY BOWL BACKGROUND (inpaint fish + left plant + right plant with smooth row-sampled water!)
        bool[] removeMask = new bool[W * H];
        for (int i = 0; i < W * H; i++) {
            if (fishMask[i] || leftPlantMask[i] || rightPlantMask[i]) removeMask[i] = true;
        }
        // Dilate removeMask by 2px so no residual dark outline shadow stays on the empty water
        bool[] removeDil = (bool[])removeMask.Clone();
        for (int step = 0; step < 2; step++) {
            bool[] next = (bool[])removeDil.Clone();
            for (int y = 205; y <= 386; y++) {
                for (int x = 66; x <= 448; x++) {
                    int p = y * W + x;
                    if (removeDil[p]) continue;
                    if (removeDil[p - 1] || removeDil[p + 1] || removeDil[p - W] || removeDil[p + W]) {
                        int o = p * 4;
                        int b = src[o], g = src[o + 1], r = src[o + 2];
                        int lum = (r * 3 + g * 6 + b) / 10;
                        // Only dilate into dark fringe/water transition, NOT into tan pebbles!
                        bool isPebble = (r > g + 14 && lum > 110 && y > 362);
                        if (!isPebble && (lum < 165 || IsWaterPixel(src, p))) next[p] = true;
                    }
                }
            }
            removeDil = next;
        }

        byte[] bowlBg = (byte[])src.Clone();
        for (int y = 200; y <= 390; y++) {
            // Find horizontal water span inside the bowl at row y for smooth linear interpolation
            for (int x = 62; x <= 452; x++) {
                int p = y * W + x;
                if (!removeDil[p]) continue;

                // Search nearest clean pure-blue water pixel to the left and right on the same row (skipping white glass glare!)
                int lx = -1, rx = -1;
                for (int dx = 1; dx < 240; dx++) {
                    if (lx < 0 && x - dx >= 50) {
                        int lp = y * W + (x - dx);
                        if (!removeDil[lp] && IsPureBlueWater(src, lp)) lx = x - dx;
                    }
                    if (rx < 0 && x + dx < W - 50) {
                        int rp = y * W + (x + dx);
                        if (!removeDil[rp] && IsPureBlueWater(src, rp)) rx = x + dx;
                    }
                    if (lx >= 0 && rx >= 0) break;
                }

                double rr = 165, gg = 220, bb = 248;
                if (lx >= 0 && rx >= 0) {
                    double t = (double)(x - lx) / (rx - lx);
                    int lo = (y * W + lx) * 4;
                    int ro = (y * W + rx) * 4;
                    bb = src[lo] * (1 - t) + src[ro] * t;
                    gg = src[lo + 1] * (1 - t) + src[ro + 1] * t;
                    rr = src[lo + 2] * (1 - t) + src[ro + 2] * t;
                } else if (lx >= 0) {
                    int lo = (y * W + lx) * 4;
                    bb = src[lo]; gg = src[lo + 1]; rr = src[lo + 2];
                } else if (rx >= 0) {
                    int ro = (y * W + rx) * 4;
                    bb = src[ro]; gg = src[ro + 1]; rr = src[ro + 2];
                } else {
                    // Sample directly above if row is near pebbles
                    for (int dy = 1; dy < 40; dy++) {
                        int up = (y - dy) * W + x;
                        if (!removeDil[up] && IsWaterPixel(src, up)) {
                            int uo = up * 4;
                            bb = src[uo]; gg = src[uo + 1]; rr = src[uo + 2];
                            break;
                        }
                    }
                }
                int o = p * 4;
                bowlBg[o] = (byte)Math.Round(bb);
                bowlBg[o + 1] = (byte)Math.Round(gg);
                bowlBg[o + 2] = (byte)Math.Round(rr);
                bowlBg[o + 3] = 255;
            }
        }

        // Light 1-pass gentle smoothing strictly on the inpainted water zone so transitions are invisible
        byte[] smoothBg = (byte[])bowlBg.Clone();
        for (int y = 202; y <= 388; y++) {
            for (int x = 64; x <= 450; x++) {
                int p = y * W + x;
                if (!removeDil[p]) continue;
                int o = p * 4;
                for (int c = 0; c < 3; c++) {
                    int sum = bowlBg[o + c] * 4 + bowlBg[o - 4 + c] + bowlBg[o + 4 + c] + bowlBg[o - W * 4 + c] + bowlBg[o + W * 4 + c];
                    smoothBg[o + c] = (byte)(sum / 8);
                }
            }
        }
        bowlBg = smoothBg;

        byte[] fishPx = ExtractComponentClean(src, W, H, fishMask);
        byte[] leftPx = ExtractComponentClean(src, W, H, leftPlantMask);
        byte[] rightPx = ExtractComponentClean(src, W, H, rightPlantMask);

        string pBg = Path.Combine(outDir, "goldfish-bowl-bg.png");
        string pFish = Path.Combine(outDir, "goldfish-fish.png");
        string pLeft = Path.Combine(outDir, "goldfish-plant-left.png");
        string pRight = Path.Combine(outDir, "goldfish-plant-right.png");

        SaveRgba(bowlBg, W, H, pBg);
        SaveRgba(fishPx, W, H, pFish);
        SaveRgba(leftPx, W, H, pLeft);
        SaveRgba(rightPx, W, H, pRight);

        // Compose 4-panel dark audit sheet so we can visually inspect every single layer!
        using (Bitmap audit = new Bitmap(1024, 280, PixelFormat.Format32bppArgb))
        using (Graphics g = Graphics.FromImage(audit))
        using (Font f = new Font("Segoe UI", 10, FontStyle.Bold))
        using (Brush br = new SolidBrush(Color.FromArgb(230, 240, 235, 255))) {
            g.Clear(Color.FromArgb(255, 26, 16, 36));
            g.InterpolationMode = InterpolationMode.HighQualityBicubic;
            string[] files = { pBg, pFish, pLeft, pRight };
            string[] labels = { "1. Empty Bowl BG", "2. Swimming Fish", "3. Left Plant", "4. Right Plant" };
            for (int i = 0; i < 4; i++) {
                using (Bitmap b = new Bitmap(files[i])) {
                    g.DrawImage(b, new Rectangle(i * 256 + 8, 8, 240, 240));
                }
                g.DrawString(labels[i], f, br, i * 256 + 14, 252);
            }
            Directory.CreateDirectory(Path.GetDirectoryName(auditPath));
            audit.Save(auditPath, ImageFormat.Png);
        }

        return string.Format("fishBox=({0},{1})-({2},{3}) size={4}px -> saved 4 layers cleanly",
            fMinX, fMinY, fMaxX, fMaxY, bestFSize);
    }
}
"@

Add-Type -TypeDefinition $csharp -ReferencedAssemblies System.Drawing
$res = [AquariumLayerSplitter]::Split((Join-Path (Get-Location) $SrcPath), (Join-Path (Get-Location) $OutDir), $AuditPath)
Write-Output $res
