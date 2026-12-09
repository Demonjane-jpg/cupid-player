param(
    [string]$AnimalsDir = "src\renderer\assets\animals",
    [string]$OutDarkPath = "C:\Users\user\.gemini\antigravity\brain\0ed57a60-ef0d-41c9-b96c-f4943c02a69f\scratch\animals_v2_dark_audit.png",
    [string]$OutCyanPath = "C:\Users\user\.gemini\antigravity\brain\0ed57a60-ef0d-41c9-b96c-f4943c02a69f\scratch\animals_v2_cyan_audit.png"
)

Add-Type -AssemblyName System.Drawing

$ids = @(
    "black-cat", "orange-tabby-cat", "calico-cat", "white-cat", "puppy", "bunny",
    "fox", "frog", "hamster", "guinea-pig", "ferret", "axolotl",
    "turtle", "goldfish-aquarium", "gecko", "owl", "crow", "bat",
    "duck", "raccoon", "possum", "capybara", "red-panda", "mini-dragon"
)

$csharp = @"
using System;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Drawing.Imaging;
using System.IO;
using System.Runtime.InteropServices;

public static class AnimalSpriteAuditor {
    public static string AuditAndCompose(string dir, string[] ids, string outDark, string outCyan) {
        int cols = 6, rows = 4, cell = 240;
        int W = cols * cell, H = rows * cell;
        var report = new System.Text.StringBuilder();
        int totalWhiteFringe = 0;

        using (Bitmap darkBmp = new Bitmap(W, H, PixelFormat.Format32bppArgb))
        using (Bitmap cyanBmp = new Bitmap(W, H, PixelFormat.Format32bppArgb))
        using (Graphics gDark = Graphics.FromImage(darkBmp))
        using (Graphics gCyan = Graphics.FromImage(cyanBmp))
        using (Pen pDark = new Pen(Color.FromArgb(80, 120, 95, 145), 1))
        using (Pen pCyan = new Pen(Color.FromArgb(90, 0, 110, 150), 1))
        using (Font font = new Font("Segoe UI", 9, FontStyle.Bold))
        using (Brush bLight = new SolidBrush(Color.FromArgb(220, 240, 230, 255)))
        using (Brush bDarkText = new SolidBrush(Color.FromArgb(230, 20, 20, 40))) {
            gDark.Clear(Color.FromArgb(255, 26, 16, 36));
            gCyan.Clear(Color.FromArgb(255, 0, 212, 255));
            gDark.InterpolationMode = InterpolationMode.HighQualityBicubic;
            gCyan.InterpolationMode = InterpolationMode.HighQualityBicubic;

            for (int idx = 0; idx < ids.Length; idx++) {
                string id = ids[idx];
                string path = Path.Combine(dir, id + ".png");
                int c = idx % cols;
                int r = idx / cols;
                int ox = c * cell;
                int oy = r * cell;

                gDark.DrawRectangle(pDark, ox, oy, cell, cell);
                gCyan.DrawRectangle(pCyan, ox, oy, cell, cell);

                if (!File.Exists(path)) {
                    report.AppendLine(id + ": MISSING");
                    continue;
                }

                using (Bitmap sp = new Bitmap(path)) {
                    gDark.DrawImage(sp, new Rectangle(ox + 10, oy + 6, cell - 20, cell - 24));
                    gCyan.DrawImage(sp, new Rectangle(ox + 10, oy + 6, cell - 20, cell - 24));
                    gDark.DrawString(id, font, bLight, ox + 6, oy + cell - 18);
                    gCyan.DrawString(id, font, bDarkText, ox + 6, oy + cell - 18);

                    // Pixel-level audit: count bright neutral white fringe touching transparent pixels
                    int sw = sp.Width, sh = sp.Height;
                    var data = sp.LockBits(new Rectangle(0, 0, sw, sh), ImageLockMode.ReadOnly, PixelFormat.Format32bppArgb);
                    byte[] raw = new byte[Math.Abs(data.Stride) * sh];
                    Marshal.Copy(data.Scan0, raw, 0, raw.Length);
                    sp.UnlockBits(data);

                    int fringeCount = 0;
                    int interiorPureWhite = 0;
                    double edgeGradSum = 0;
                    int edgeGradCnt = 0;

                    for (int y = 1; y < sh - 1; y++) {
                        for (int x = 1; x < sw - 1; x++) {
                            int o = y * data.Stride + x * 4;
                            byte a = raw[o + 3];
                            if (a < 45) continue;
                            byte b = raw[o], g = raw[o + 1], rr = raw[o + 2];
                            int maxC = Math.Max(rr, Math.Max(g, b));
                            int minC = Math.Min(rr, Math.Min(g, b));
                            int lum = (rr * 3 + g * 6 + b) / 10;

                            bool touchesTrans =
                                raw[o - 4 + 3] < 20 || raw[o + 4 + 3] < 20 ||
                                raw[o - data.Stride + 3] < 20 || raw[o + data.Stride + 3] < 20;

                            if (touchesTrans && lum > 205 && (maxC - minC) <= 22) {
                                fringeCount++;
                            }
                            if (!touchesTrans && a > 220 && rr >= 250 && g >= 250 && b >= 250) {
                                interiorPureWhite++;
                            }
                            if (a > 200 && raw[o + 4 + 3] > 200) {
                                int lumR = (raw[o + 6] * 3 + raw[o + 5] * 6 + raw[o + 4]) / 10;
                                int diff = Math.Abs(lum - lumR);
                                if (diff > 25) { edgeGradSum += diff; edgeGradCnt++; }
                            }
                        }
                    }

                    totalWhiteFringe += fringeCount;
                    double sharp = edgeGradCnt > 0 ? edgeGradSum / edgeGradCnt : 0;
                    report.AppendLine(string.Format("{0,-20} whiteFringe={1,4}  pureWhiteInt={2,5}  sharpness={3:F1}",
                        id, fringeCount, interiorPureWhite, sharp));
                }
            }

            Directory.CreateDirectory(Path.GetDirectoryName(outDark));
            darkBmp.Save(outDark, ImageFormat.Png);
            cyanBmp.Save(outCyan, ImageFormat.Png);
        }

        report.AppendLine("TOTAL_WHITE_FRINGE=" + totalWhiteFringe);
        return report.ToString();
    }
}
"@

Add-Type -TypeDefinition $csharp -ReferencedAssemblies System.Drawing
$res = [AnimalSpriteAuditor]::AuditAndCompose((Join-Path (Get-Location) $AnimalsDir), $ids, $OutDarkPath, $OutCyanPath)
Write-Output $res
