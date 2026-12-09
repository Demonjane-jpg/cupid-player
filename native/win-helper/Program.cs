using System.Diagnostics;
using System.Runtime.InteropServices;
using System.Text;
using System.Text.Json;
using System.Text.Json.Serialization;
using Windows.Media;
using Windows.Media.Control;
using Windows.Storage.Streams;

namespace CupidWinHelper;

internal static class Program
{
    private static GlobalSystemMediaTransportControlsSessionManager? _manager;
    private static GlobalSystemMediaTransportControlsSession? _spotifySession;
    private static readonly SemaphoreSlim _emitLock = new(1, 1);
    private static string _lastArtKey = string.Empty;
    private static string _lastEmittedArtKey = string.Empty;
    private static string? _cachedArtDataUrl;

    public static async Task Main()
    {
        Console.InputEncoding = Encoding.UTF8;
        Console.OutputEncoding = Encoding.UTF8;

        try
        {
            _manager = await GlobalSystemMediaTransportControlsSessionManager.RequestAsync();
            _manager.SessionsChanged += async (_, _) =>
            {
                BindSpotifySession();
                await EmitStateAsync();
            };
            BindSpotifySession();
        }
        catch (Exception ex)
        {
            WriteJson(new { type = "error", message = $"GSMTC init error: {ex.Message}" });
        }

        await EmitStateAsync();

        // Lightweight 2s heartbeat to detect Spotify process launch/close and volume changes
        using var cts = new CancellationTokenSource();
        _ = Task.Run(async () =>
        {
            while (!cts.Token.IsCancellationRequested)
            {
                try
                {
                    await Task.Delay(2000, cts.Token);
                    BindSpotifySession();
                    await EmitStateAsync();
                }
                catch (OperationCanceledException)
                {
                    break;
                }
                catch
                {
                    // Ignore transient COM/WinRT hiccups
                }
            }
        });

        string? line;
        while ((line = await Console.In.ReadLineAsync()) != null)
        {
            if (string.IsNullOrWhiteSpace(line)) continue;
            try
            {
                using var doc = JsonDocument.Parse(line);
                await HandleCommandAsync(doc.RootElement);
            }
            catch (Exception ex)
            {
                WriteJson(new { type = "error", message = ex.ToString() });
            }
        }

        cts.Cancel();
    }

    private static void BindSpotifySession()
    {
        if (_manager == null) return;
        var sessions = _manager.GetSessions();
        GlobalSystemMediaTransportControlsSession? found = null;
        foreach (var s in sessions)
        {
            var aumid = s.SourceAppUserModelId ?? string.Empty;
            if (aumid.Contains("Spotify", StringComparison.OrdinalIgnoreCase))
            {
                found = s;
                break;
            }
        }

        if (ReferenceEquals(_spotifySession, found)) return;

        if (_spotifySession != null)
        {
            _spotifySession.MediaPropertiesChanged -= OnSessionChanged;
            _spotifySession.PlaybackInfoChanged -= OnSessionChanged;
            _spotifySession.TimelinePropertiesChanged -= OnSessionChanged;
        }

        _spotifySession = found;
        if (_spotifySession != null)
        {
            _spotifySession.MediaPropertiesChanged += OnSessionChanged;
            _spotifySession.PlaybackInfoChanged += OnSessionChanged;
            _spotifySession.TimelinePropertiesChanged += OnSessionChanged;
        }
    }

    private static async void OnSessionChanged(GlobalSystemMediaTransportControlsSession sender, object args)
    {
        await EmitStateAsync();
    }

    private static bool IsSpotifyProcessRunning()
    {
        try
        {
            var procs = Process.GetProcessesByName("Spotify");
            var running = procs.Length > 0;
            foreach (var p in procs) p.Dispose();
            return running;
        }
        catch
        {
            return false;
        }
    }

    private static async Task<GlobalSystemMediaTransportControlsSession?> GetFreshSpotifySessionAsync()
    {
        try
        {
            var mgr = await GlobalSystemMediaTransportControlsSessionManager.RequestAsync();
            foreach (var s in mgr.GetSessions())
            {
                var aumid = s.SourceAppUserModelId ?? string.Empty;
                if (aumid.Contains("Spotify", StringComparison.OrdinalIgnoreCase))
                {
                    return s;
                }
            }
        }
        catch
        {
            // Fall through to null
        }
        return null;
    }

    private static async Task HandleCommandAsync(JsonElement cmd)
    {
        var action = cmd.TryGetProperty("type", out var tProp) ? tProp.GetString() : string.Empty;
        switch (action)
        {
            case "query":
                BindSpotifySession();
                _lastEmittedArtKey = string.Empty; // Force full artwork payload on explicit query
                await EmitStateAsync();
                break;

            case "play":
                {
                    var ok = false;
                    try
                    {
                        var session = await GetFreshSpotifySessionAsync();
                        if (session != null)
                        {
                            ok = await session.TryPlayAsync();
                            if (!ok) ok = await session.TryTogglePlayPauseAsync();
                        }
                    }
                    catch { }
                    if (!ok) Win32WindowHelper.SendSpotifyMediaFallback(46, 0xB3);
                    await Task.Delay(180);
                    BindSpotifySession();
                    await EmitStateAsync();
                }
                break;

            case "pause":
                {
                    var ok = false;
                    try
                    {
                        var session = await GetFreshSpotifySessionAsync();
                        if (session != null)
                        {
                            ok = await session.TryPauseAsync();
                            if (!ok) ok = await session.TryTogglePlayPauseAsync();
                        }
                    }
                    catch { }
                    if (!ok) Win32WindowHelper.SendSpotifyMediaFallback(47, 0xB3);
                    await Task.Delay(180);
                    await EmitStateAsync();
                }
                break;

            case "togglePlayPause":
                {
                    var ok = false;
                    try
                    {
                        var session = await GetFreshSpotifySessionAsync();
                        if (session != null)
                        {
                            var pb = session.GetPlaybackInfo();
                            var currentlyPlaying = pb?.PlaybackStatus ==
                                GlobalSystemMediaTransportControlsSessionPlaybackStatus.Playing;
                            ok = currentlyPlaying
                                ? await session.TryPauseAsync()
                                : await session.TryPlayAsync();
                            if (!ok) ok = await session.TryTogglePlayPauseAsync();
                        }
                    }
                    catch { }
                    if (!ok) Win32WindowHelper.SendSpotifyMediaFallback(14, 0xB3);
                    await Task.Delay(180);
                    BindSpotifySession();
                    await EmitStateAsync();
                }
                break;

            case "next":
                {
                    var ok = false;
                    try
                    {
                        var session = await GetFreshSpotifySessionAsync();
                        if (session != null) ok = await session.TrySkipNextAsync();
                    }
                    catch { }
                    if (!ok) Win32WindowHelper.SendSpotifyMediaFallback(11, 0xB0);
                    await Task.Delay(180);
                    await EmitStateAsync();
                }
                break;

            case "previous":
                {
                    var ok = false;
                    try
                    {
                        var session = await GetFreshSpotifySessionAsync();
                        if (session != null) ok = await session.TrySkipPreviousAsync();
                    }
                    catch { }
                    if (!ok) Win32WindowHelper.SendSpotifyMediaFallback(12, 0xB1);
                    await Task.Delay(180);
                    await EmitStateAsync();
                }
                break;

            case "seek":
                if (cmd.TryGetProperty("positionMs", out var posProp))
                {
                    var ms = Math.Max(0L, posProp.GetInt64());
                    try
                    {
                        var session = await GetFreshSpotifySessionAsync();
                        if (session != null)
                        {
                            long startTicks = 0;
                            try
                            {
                                var tl = session.GetTimelineProperties();
                                if (tl != null) startTicks = tl.StartTime.Ticks;
                            }
                            catch { }
                            await session.TryChangePlaybackPositionAsync(startTicks + ms * 10_000L);
                        }
                    }
                    catch { }
                    await Task.Delay(110);
                    await EmitStateAsync();
                }
                break;

            case "setShuffle":
                if (cmd.TryGetProperty("shuffle", out var shufProp))
                {
                    try
                    {
                        var session = await GetFreshSpotifySessionAsync();
                        if (session != null)
                            await session.TryChangeShuffleActiveAsync(shufProp.GetBoolean());
                    }
                    catch { }
                    await Task.Delay(90);
                    await EmitStateAsync();
                }
                break;

            case "setRepeat":
                if (cmd.TryGetProperty("repeat", out var repProp))
                {
                    var repStr = repProp.GetString() ?? "off";
                    var mode = repStr switch
                    {
                        "track" => MediaPlaybackAutoRepeatMode.Track,
                        "context" => MediaPlaybackAutoRepeatMode.List,
                        _ => MediaPlaybackAutoRepeatMode.None,
                    };
                    try
                    {
                        var session = await GetFreshSpotifySessionAsync();
                        if (session != null)
                            await session.TryChangeAutoRepeatModeAsync(mode);
                    }
                    catch { }
                    await Task.Delay(90);
                    await EmitStateAsync();
                }
                break;

            case "setVolume":
                if (cmd.TryGetProperty("volumePercent", out var volProp))
                {
                    var vol = Math.Clamp((float)(volProp.GetDouble() / 100.0), 0f, 1f);
                    CoreAudioHelper.SetSpotifyVolume(vol);
                    await EmitStateAsync();
                }
                break;

            case "setDesktopLayer":
                if (cmd.TryGetProperty("hwnd", out var hwndProp) && cmd.TryGetProperty("enabled", out var enProp))
                {
                    var hwnd = new IntPtr(hwndProp.GetInt64());
                    var enabled = enProp.GetBoolean();
                    Win32WindowHelper.SetDesktopLayer(hwnd, enabled);
                    WriteJson(new { type = "desktopLayerAck", enabled });
                }
                break;

            case "stripFrame":
                if (cmd.TryGetProperty("hwnd", out var sfHwndProp))
                {
                    var hwnd = new IntPtr(sfHwndProp.GetInt64());
                    Win32WindowHelper.StripNonClientCaption(hwnd);
                }
                break;
        }
    }

    private static async Task EmitStateAsync()
    {
        await _emitLock.WaitAsync();
        try
        {
            var isRunning = IsSpotifyProcessRunning();
            var volumePercent = CoreAudioHelper.GetSpotifyVolumePercent();

            if (_spotifySession == null)
            {
                var (winTitle, winArtist, winPlaying) = Win32WindowHelper.ReadSpotifyWindowFallback();
                WriteJson(new
                {
                    type = "state",
                    isSpotifyRunning = isRunning,
                    hasSession = !string.IsNullOrEmpty(winTitle),
                    title = winTitle,
                    artist = winArtist,
                    album = "",
                    artworkUrl = (string?)null,
                    isPlaying = winPlaying,
                    positionMs = 0L,
                    durationMs = 0L,
                    shuffle = false,
                    repeat = "off",
                    volumePercent = volumePercent ?? 80
                });
                return;
            }

            string title = "";
            string artist = "";
            string album = "";
            string? artworkUrl = _cachedArtDataUrl;

            try
            {
                var media = await _spotifySession.TryGetMediaPropertiesAsync();
                if (media != null)
                {
                    title = media.Title ?? "";
                    artist = media.Artist ?? "";
                    album = media.AlbumTitle ?? "";
                    var artKey = $"{title}|{artist}|{album}";
                    if (artKey != _lastArtKey)
                    {
                        _lastArtKey = artKey;
                        _cachedArtDataUrl = await ReadThumbnailDataUrlAsync(media.Thumbnail);
                    }
                    artworkUrl = _cachedArtDataUrl;
                }
            }
            catch
            {
                // Session may be transitioning tracks
            }

            var pb = _spotifySession.GetPlaybackInfo();
            var isPlaying = pb?.PlaybackStatus == GlobalSystemMediaTransportControlsSessionPlaybackStatus.Playing;
            var shuffle = pb?.IsShuffleActive ?? false;
            var repeat = pb?.AutoRepeatMode switch
            {
                MediaPlaybackAutoRepeatMode.Track => "track",
                MediaPlaybackAutoRepeatMode.List => "context",
                _ => "off",
            };

            long posMs = 0;
            long durMs = 0;
            try
            {
                var tl = _spotifySession.GetTimelineProperties();
                if (tl != null)
                {
                    durMs = Math.Max(0L, (long)(tl.EndTime - tl.StartTime).TotalMilliseconds);
                    var rawPosMs = (long)(tl.Position - tl.StartTime).TotalMilliseconds;
                    if (isPlaying && tl.LastUpdatedTime != default)
                    {
                        var elapsed = (long)(DateTimeOffset.UtcNow - tl.LastUpdatedTime).TotalMilliseconds;
                        if (elapsed > 0 && elapsed < 300_000)
                        {
                            rawPosMs += elapsed;
                        }
                    }
                    posMs = durMs > 0 ? Math.Clamp(rawPosMs, 0L, durMs) : Math.Max(0L, rawPosMs);
                }
            }
            catch
            {
                // Ignore timeline transient
            }

            var artUnchanged = !string.IsNullOrEmpty(_lastArtKey) && _lastArtKey == _lastEmittedArtKey;
            if (!artUnchanged)
            {
                _lastEmittedArtKey = _lastArtKey;
            }

            WriteJson(new
            {
                type = "state",
                isSpotifyRunning = isRunning || _spotifySession != null,
                hasSession = true,
                title,
                artist,
                album,
                artworkUrl = artUnchanged ? null : artworkUrl,
                artworkUnchanged = artUnchanged,
                isPlaying,
                positionMs = posMs,
                durationMs = durMs,
                shuffle,
                repeat,
                volumePercent = volumePercent ?? 80
            });
        }
        finally
        {
            _emitLock.Release();
        }
    }

    private static async Task<string?> ReadThumbnailDataUrlAsync(IRandomAccessStreamReference? thumbRef)
    {
        if (thumbRef == null) return null;
        try
        {
            using var stream = await thumbRef.OpenReadAsync();
            var size = (uint)stream.Size;
            if (size == 0 || size > 6 * 1024 * 1024) return null;

            var bytes = new byte[size];
            using var reader = new DataReader(stream);
            await reader.LoadAsync(size);
            reader.ReadBytes(bytes);

            var mime = string.IsNullOrWhiteSpace(stream.ContentType) ? "image/jpeg" : stream.ContentType;
            return $"data:{mime};base64,{Convert.ToBase64String(bytes)}";
        }
        catch
        {
            return null;
        }
    }

    private static readonly JsonSerializerOptions _jsonOpts = new()
    {
        PropertyNamingPolicy = JsonNamingPolicy.CamelCase,
        DefaultIgnoreCondition = JsonIgnoreCondition.Never,
    };

    private static void WriteJson(object payload)
    {
        var json = JsonSerializer.Serialize(payload, _jsonOpts);
        lock (Console.Out)
        {
            Console.Out.WriteLine(json);
            Console.Out.Flush();
        }
    }
}

internal static class Win32WindowHelper
{
    private static readonly IntPtr HWND_BOTTOM = new(1);
    private static readonly IntPtr HWND_NOTOPMOST = new(-2);
    private const uint SWP_NOSIZE = 0x0001;
    private const uint SWP_NOMOVE = 0x0002;
    private const uint SWP_NOZORDER = 0x0004;
    private const uint SWP_NOACTIVATE = 0x0010;
    private const uint SWP_FRAMECHANGED = 0x0020;
    private const int GWL_STYLE = -16;
    private const int GWL_EXSTYLE = -20;
    private const long WS_POPUP = 0x80000000L;
    private const long WS_CAPTION = 0x00C00000L;
    private const long WS_SYSMENU = 0x00080000L;
    private const long WS_THICKFRAME = 0x00040000L;
    private const long WS_MINIMIZEBOX = 0x00020000L;
    private const long WS_MAXIMIZEBOX = 0x00010000L;
    private const long WS_BORDER = 0x00800000L;
    private const long WS_DLGFRAME = 0x00400000L;
    private const long WS_EX_TOOLWINDOW = 0x00000080L;
    private const uint WM_APPCOMMAND = 0x0319;
    private const uint KEYEVENTF_KEYUP = 0x0002;
    private const int DWMWA_NCRENDERING_POLICY = 2;
    private const int DWMNCRP_DISABLED = 1;
    private const int DWMWA_WINDOW_CORNER_PREFERENCE = 33;
    private const int DWMWCP_DONOTROUND = 1;

    [StructLayout(LayoutKind.Sequential)]
    private struct MARGINS { public int Left, Right, Top, Bottom; }

    [DllImport("dwmapi.dll")]
    private static extern int DwmSetWindowAttribute(IntPtr hwnd, int attr, ref int attrValue, int attrSize);

    [DllImport("dwmapi.dll")]
    private static extern int DwmExtendFrameIntoClientArea(IntPtr hwnd, ref MARGINS pMarInset);

    private delegate bool EnumWindowsProc(IntPtr hWnd, IntPtr lParam);

    [DllImport("user32.dll", SetLastError = true)]
    private static extern bool EnumWindows(EnumWindowsProc lpEnumFunc, IntPtr lParam);

    [DllImport("user32.dll", SetLastError = true)]
    private static extern uint GetWindowThreadProcessId(IntPtr hWnd, out uint lpdwProcessId);

    [DllImport("user32.dll", CharSet = CharSet.Unicode, SetLastError = true)]
    private static extern int GetClassNameW(IntPtr hWnd, StringBuilder lpClassName, int nMaxCount);

    [DllImport("user32.dll", SetLastError = true)]
    private static extern bool PostMessageW(IntPtr hWnd, uint Msg, IntPtr wParam, IntPtr lParam);

    [DllImport("user32.dll", SetLastError = true)]
    private static extern void keybd_event(byte bVk, byte bScan, uint dwFlags, UIntPtr dwExtraInfo);

    [DllImport("user32.dll", SetLastError = true)]
    private static extern bool SetWindowPos(IntPtr hWnd, IntPtr hWndInsertAfter, int X, int Y, int cx, int cy, uint uFlags);

    [DllImport("user32.dll", EntryPoint = "GetWindowLongPtrW", SetLastError = true)]
    private static extern IntPtr GetWindowLongPtr(IntPtr hWnd, int nIndex);

    [DllImport("user32.dll", EntryPoint = "SetWindowLongPtrW", SetLastError = true)]
    private static extern IntPtr SetWindowLongPtr(IntPtr hWnd, int nIndex, IntPtr dwNewLong);

    public static void StripNonClientCaption(IntPtr hwnd)
    {
        if (hwnd == IntPtr.Zero) return;
        // Convert WS_OVERLAPPED transparent window to true WS_POPUP with zero caption/border/sysmenu
        // so Windows 11 DefWindowProc/DWM never draws the classic pale-blue title strip.
        var style = GetWindowLongPtr(hwnd, GWL_STYLE).ToInt64();
        var cleaned = (style & ~(WS_CAPTION | WS_THICKFRAME | WS_BORDER | WS_DLGFRAME | WS_SYSMENU | WS_MINIMIZEBOX | WS_MAXIMIZEBOX)) | WS_POPUP;
        if (cleaned != style)
        {
            SetWindowLongPtr(hwnd, GWL_STYLE, new IntPtr(cleaned));
        }

        try
        {
            int ncPolicy = DWMNCRP_DISABLED;
            DwmSetWindowAttribute(hwnd, DWMWA_NCRENDERING_POLICY, ref ncPolicy, sizeof(int));
            int cornerPref = DWMWCP_DONOTROUND;
            DwmSetWindowAttribute(hwnd, DWMWA_WINDOW_CORNER_PREFERENCE, ref cornerPref, sizeof(int));
            var margins = new MARGINS { Left = -1, Right = -1, Top = -1, Bottom = -1 };
            DwmExtendFrameIntoClientArea(hwnd, ref margins);
        }
        catch { }

        SetWindowPos(hwnd, IntPtr.Zero, 0, 0, 0, 0,
            SWP_NOMOVE | SWP_NOSIZE | SWP_NOZORDER | SWP_NOACTIVATE | SWP_FRAMECHANGED);
    }

    public static void SendSpotifyMediaFallback(int appCommand, byte vkMediaKey)
    {
        bool sentToSpotifyWindow = false;
        try
        {
            var spotifyPids = new HashSet<uint>();
            foreach (var p in Process.GetProcessesByName("Spotify"))
            {
                spotifyPids.Add((uint)p.Id);
                p.Dispose();
            }

            if (spotifyPids.Count > 0)
            {
                EnumWindows((hWnd, _) =>
                {
                    GetWindowThreadProcessId(hWnd, out var pid);
                    if (spotifyPids.Contains(pid))
                    {
                        var sb = new StringBuilder(64);
                        GetClassNameW(hWnd, sb, 64);
                        if (sb.ToString().StartsWith("Chrome_WidgetWin", StringComparison.OrdinalIgnoreCase))
                        {
                            PostMessageW(hWnd, WM_APPCOMMAND, hWnd, new IntPtr(appCommand << 16));
                            sentToSpotifyWindow = true;
                            return false; // Send to ONE primary Spotify window only (avoid double-toggle!)
                        }
                    }
                    return true;
                }, IntPtr.Zero);
            }
        }
        catch
        {
            // Ignore window enum errors
        }

        if (!sentToSpotifyWindow)
        {
            // Last-resort OS media key pulse if Spotify has no top-level HWND
            keybd_event(vkMediaKey, 0, 0, UIntPtr.Zero);
            keybd_event(vkMediaKey, 0, KEYEVENTF_KEYUP, UIntPtr.Zero);
        }
    }

    public static (string title, string artist, bool isPlaying) ReadSpotifyWindowFallback()
    {
        try
        {
            foreach (var p in Process.GetProcessesByName("Spotify"))
            {
                try
                {
                    var wt = p.MainWindowTitle?.Trim() ?? string.Empty;
                    if (string.IsNullOrEmpty(wt)) continue;
                    if (wt.Equals("Spotify", StringComparison.OrdinalIgnoreCase) ||
                        wt.Equals("Spotify Free", StringComparison.OrdinalIgnoreCase) ||
                        wt.Equals("Spotify Premium", StringComparison.OrdinalIgnoreCase))
                    {
                        return ("Paused", "Spotify Ready", false);
                    }
                    var sepIdx = wt.IndexOf(" - ", StringComparison.Ordinal);
                    if (sepIdx > 0)
                    {
                        var artist = wt[..sepIdx].Trim();
                        var title = wt[(sepIdx + 3)..].Trim();
                        return (title, artist, true);
                    }
                }
                finally
                {
                    p.Dispose();
                }
            }
        }
        catch
        {
            // Ignore fallback errors
        }
        return ("", "", false);
    }

    public static void SetDesktopLayer(IntPtr hwnd, bool enabled)
    {
        if (hwnd == IntPtr.Zero) return;
        var exStyle = GetWindowLongPtr(hwnd, GWL_EXSTYLE).ToInt64();
        if (enabled)
        {
            exStyle |= WS_EX_TOOLWINDOW;
            SetWindowLongPtr(hwnd, GWL_EXSTYLE, new IntPtr(exStyle));
            SetWindowPos(hwnd, HWND_BOTTOM, 0, 0, 0, 0, SWP_NOMOVE | SWP_NOSIZE | SWP_NOACTIVATE);
        }
        else
        {
            SetWindowPos(hwnd, HWND_NOTOPMOST, 0, 0, 0, 0, SWP_NOMOVE | SWP_NOSIZE | SWP_NOACTIVATE);
        }
    }
}

internal static class CoreAudioHelper
{
    public static int? GetSpotifyVolumePercent()
    {
        try
        {
            float? found = null;
            WithSpotifySessions(vol =>
            {
                if (vol.GetMasterVolume(out var level) == 0 && found == null)
                {
                    found = level;
                }
            });
            return found.HasValue ? (int)Math.Round(found.Value * 100f) : null;
        }
        catch
        {
            return null;
        }
    }

    public static void SetSpotifyVolume(float level)
    {
        try
        {
            var g = Guid.Empty;
            WithSpotifySessions(vol => vol.SetMasterVolume(level, ref g));
        }
        catch
        {
            // Ignore audio COM errors
        }
    }

    private static void WithSpotifySessions(Action<ISimpleAudioVolume> callback)
    {
        var spotifyPids = new HashSet<uint>();
        foreach (var p in Process.GetProcessesByName("Spotify"))
        {
            spotifyPids.Add((uint)p.Id);
            p.Dispose();
        }
        if (spotifyPids.Count == 0) return;

        var clsid = new Guid("BCDE0395-E52F-467C-8E3D-C4579291692E"); // MMDeviceEnumerator
        var type = Type.GetTypeFromCLSID(clsid);
        if (type == null) return;

        var enumeratorObj = Activator.CreateInstance(type);
        if (enumeratorObj is not IMMDeviceEnumerator enumerator) return;

        try
        {
            if (enumerator.GetDefaultAudioEndpoint(0 /* eRender */, 1 /* eMultimedia */, out var device) != 0 || device == null)
                return;

            try
            {
                var iidSessionMgr2 = typeof(IAudioSessionManager2).GUID;
                if (device.Activate(ref iidSessionMgr2, 23 /* CLSCTX_ALL */, IntPtr.Zero, out var mgrObj) != 0 ||
                    mgrObj is not IAudioSessionManager2 mgr2)
                    return;

                try
                {
                    if (mgr2.GetSessionEnumerator(out var sessionEnum) != 0 || sessionEnum == null) return;
                    try
                    {
                        sessionEnum.GetCount(out var count);
                        for (int i = 0; i < count; i++)
                        {
                            if (sessionEnum.GetSession(i, out var ctrl) != 0 || ctrl == null) continue;
                            try
                            {
                                if (ctrl is IAudioSessionControl2 ctrl2 &&
                                    ctrl2.GetProcessId(out var pid) == 0 &&
                                    spotifyPids.Contains(pid) &&
                                    ctrl is ISimpleAudioVolume simpleVol)
                                {
                                    callback(simpleVol);
                                }
                            }
                            finally
                            {
                                Marshal.ReleaseComObject(ctrl);
                            }
                        }
                    }
                    finally
                    {
                        Marshal.ReleaseComObject(sessionEnum);
                    }
                }
                finally
                {
                    Marshal.ReleaseComObject(mgr2);
                }
            }
            finally
            {
                Marshal.ReleaseComObject(device);
            }
        }
        finally
        {
            Marshal.ReleaseComObject(enumeratorObj);
        }
    }

    [ComImport, Guid("A95664D2-9614-4F35-A746-DE8DB63617E6"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    private interface IMMDeviceEnumerator
    {
        int EnumAudioEndpoints(int dataFlow, int dwStateMask, out IntPtr ppDevices);
        [PreserveSig]
        int GetDefaultAudioEndpoint(int dataFlow, int role, out IMMDevice? ppEndpoint);
    }

    [ComImport, Guid("D666063F-1587-4E43-81F1-B948E807363F"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    private interface IMMDevice
    {
        [PreserveSig]
        int Activate(ref Guid iid, int dwClsCtx, IntPtr pActivationParams, [MarshalAs(UnmanagedType.IUnknown)] out object? ppInterface);
    }

    [ComImport, Guid("77AA99A0-1BD6-484F-8BC7-2C654C9A9B6F"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    private interface IAudioSessionManager2
    {
        int GetAudioSessionControl(IntPtr AudioSessionGuid, uint StreamFlags, out IntPtr SessionControl);
        int GetSimpleAudioVolume(IntPtr AudioSessionGuid, uint StreamFlags, out IntPtr AudioVolume);
        [PreserveSig]
        int GetSessionEnumerator(out IAudioSessionEnumerator? SessionEnum);
    }

    [ComImport, Guid("E2F5BB11-0570-40CA-ACDD-3AA01277DEE8"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    private interface IAudioSessionEnumerator
    {
        [PreserveSig]
        int GetCount(out int SessionCount);
        [PreserveSig]
        int GetSession(int SessionCount, out IAudioSessionControl? Session);
    }

    [ComImport, Guid("F4B1A599-7266-4319-A8CA-E70ACB11E8CD"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    private interface IAudioSessionControl
    {
    }

    [ComImport, Guid("BFB7FF88-7239-4FC9-8FA2-07C950BE9C6D"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    private interface IAudioSessionControl2
    {
        int GetState(out int pRetVal);
        int GetDisplayName([MarshalAs(UnmanagedType.LPWStr)] out string pRetVal);
        int SetDisplayName([MarshalAs(UnmanagedType.LPWStr)] string Value, ref Guid EventContext);
        int GetIconPath([MarshalAs(UnmanagedType.LPWStr)] out string pRetVal);
        int SetIconPath([MarshalAs(UnmanagedType.LPWStr)] string Value, ref Guid EventContext);
        int GetGroupingParam(out Guid pRetVal);
        int SetGroupingParam(ref Guid Override, ref Guid EventContext);
        int RegisterAudioSessionNotification(IntPtr NewNotifications);
        int UnregisterAudioSessionNotification(IntPtr NewNotifications);
        [PreserveSig]
        int GetSessionIdentifier([MarshalAs(UnmanagedType.LPWStr)] out string pRetVal);
        [PreserveSig]
        int GetSessionInstanceIdentifier([MarshalAs(UnmanagedType.LPWStr)] out string pRetVal);
        [PreserveSig]
        int GetProcessId(out uint pRetVal);
        int IsSystemSoundsSession();
        int SetDuckingPreference(bool optOut);
    }

    [ComImport, Guid("87CE5498-68D6-44E5-9215-6DA47EF883D8"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    private interface ISimpleAudioVolume
    {
        [PreserveSig]
        int SetMasterVolume(float fLevel, ref Guid EventContext);
        [PreserveSig]
        int GetMasterVolume(out float pfLevel);
        [PreserveSig]
        int SetMute(bool bMute, ref Guid EventContext);
        [PreserveSig]
        int GetMute(out bool pbMute);
    }
}
