import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  deriveShadedPlanes,
  ensureContrastText,
  fillSpecToCss,
} from '../../shared/colorEngine';
import { suggestSmartFolders } from '../../shared/folderOrganizer';
import { formatTimestampMs } from '../../shared/turntableMath';
import {
  AppConfig,
  LibraryWindowState,
  MusicVideoLookupResult,
  PlaybackState,
  PlaylistFolder,
  SpotifyAlbumDetail,
  SpotifyAlbumSummary,
  SpotifyArtistDetail,
  SpotifyArtistSummary,
  SpotifyCommand,
  SpotifyHomeFeed,
  SpotifyPlaylistDetail,
  SpotifyPlaylistSummary,
  SpotifyQueueState,
  SpotifySearchResults,
  SpotifyTrackItem,
  TrackLyricsResult,
} from '../../shared/types';
import { getBridge } from '../hooks/useCupidAppState';
import { LiveAnimationState } from '../hooks/useWidgetAnimationEngine';
import { ThemedFolderIcon } from '../components/ThemedFolderIcon';
import {
  getLibraryPatternStyle,
  LibraryDecorationsOverlay,
} from './LibraryDecorationsOverlay';
import { libraryCache } from './libraryCache';
import { LibraryPlaybackBar } from './LibraryPlaybackBar';
import { LyricsCanvasView } from './LyricsCanvasView';
import { MusicVideoPlayer } from './MusicVideoPlayer';
import { NowPlayingSidePanel } from './NowPlayingSidePanel';
import { SpotifyPlaylistEmbed } from './SpotifyPlaylistEmbed';

function formatPlaylistDuration(totalMs: number): string {
  const totalSec = Math.max(0, Math.round(totalMs / 1000));
  const hrs = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  if (hrs > 0) return `${hrs} hr ${mins} min`;
  if (mins > 0) return `${mins} min ${secs} sec`;
  return `${secs} sec`;
}

type NavRoute =
  | { view: 'home' }
  | { view: 'search' }
  | { view: 'liked' }
  | { view: 'albums' }
  | { view: 'artists' }
  | { view: 'playlist'; id: string }
  | { view: 'album'; id: string }
  | { view: 'artist'; id: string };

interface CupidLibraryViewProps {
  config: AppConfig;
  playback: PlaybackState;
  animState: LiveAnimationState;
  libraryWindowState: LibraryWindowState;
  source: 'integrated' | 'companion';
  onCommand: (cmd: SpotifyCommand) => void;
  onUpdateConfig?: (updater: (prev: AppConfig) => AppConfig) => void;
}

/**
 * Full Custom-Themed Spotify Music Library Interface inspired by the attached pastel reference,
 * wrapped in Cupid Player's signature bow/heart double-bordered shell with customizable
 * weaving botanical vines, lace trim, pixel stickers, and live Spotify synchronization.
 */
export const CupidLibraryView: React.FC<CupidLibraryViewProps> = ({
  config,
  playback,
  animState,
  libraryWindowState,
  source,
  onCommand,
  onUpdateConfig,
}) => {
  const theme = config.activeTheme;
  const isNight = animState.nightFactor > 0.5;
  const decorations = config.library.decorations;
  const shellPlanes = deriveShadedPlanes(
    theme.widgetBackground.primary,
    theme.shadowsAndGlow.shadowColor
  );
  const accentPlanes = deriveShadedPlanes(
    theme.accentColor.primary,
    theme.shadowsAndGlow.shadowColor
  );
  const btnPlanes = deriveShadedPlanes(
    theme.buttonsAndControls.primary,
    theme.shadowsAndGlow.shadowColor
  );

  const textPrimary = ensureContrastText(theme.primaryText, shellPlanes.topFace);
  const textSecondary = ensureContrastText(theme.secondaryText, shellPlanes.topFace, 3.0);
  const patternStyle = getLibraryPatternStyle(decorations.libraryPattern, theme, isNight);

  // Inline Quick Spotify Connect state
  const [clientIdDraft, setClientIdDraft] = useState(config.spotify.clientId);
  const [connectingSpotify, setConnectingSpotify] = useState(false);
  const [showIdSetup, setShowIdSetup] = useState(false);

  useEffect(() => {
    setClientIdDraft(config.spotify.clientId);
  }, [config.spotify.clientId]);

  // Navigation history stack (< / >)
  const [history, setHistory] = useState<NavRoute[]>([{ view: 'home' }]);
  const [histIdx, setHistIdx] = useState(0);
  const currentRoute = history[histIdx] ?? { view: 'home' };

  const navigate = useCallback(
    (next: NavRoute) => {
      setHistory((prev) => [...prev.slice(0, histIdx + 1), next]);
      setHistIdx((i) => i + 1);
    },
    [histIdx]
  );

  // UI Layout states (including Spotify-style draggable resizable left sidebar!)
  const [sidebarWidth, setSidebarWidth] = useState<number>(config.library.sidebarWidth ?? 252);
  const lastExpandedSidebarWidthRef = useRef<number>(
    Math.max(210, config.library.sidebarWidth ?? 252)
  );
  const sidebarDragRef = useRef<{ startX: number; startW: number } | null>(null);
  const [isDraggingSidebar, setIsDraggingSidebar] = useState(false);
  const sidebarExpanded = sidebarWidth >= 150;

  const [sidebarFilter, setSidebarFilter] = useState<
    'all' | 'folders' | 'playlists' | 'albums' | 'artists'
  >('all');
  const [sidebarQuery, setSidebarQuery] = useState('');
  const [sidebarSort, setSidebarSort] = useState<'recents' | 'alpha'>('recents');
  const [homeFilter, setHomeFilter] = useState<'all' | 'music' | 'playlists' | 'albums'>('all');
  const [restrictedViewTab, setRestrictedViewTab] = useState<'embed' | 'queue'>('embed');
  const [showRightPanel, setShowRightPanel] = useState(true);
  const [showLyricsCanvas, setShowLyricsCanvas] = useState(false);
  const [lyrics, setLyrics] = useState<TrackLyricsResult | null>(null);
  const [lyricsLoading, setLyricsLoading] = useState(false);
  const [refreshNonce, setRefreshNonce] = useState(0);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchTab, setSearchTab] = useState<'all' | 'tracks' | 'artists' | 'albums' | 'playlists'>('all');
  const [playlistFilter, setPlaylistFilter] = useState('');
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (!isDraggingSidebar && typeof config.library.sidebarWidth === 'number') {
      setSidebarWidth(config.library.sidebarWidth);
      if (config.library.sidebarWidth >= 150) {
        lastExpandedSidebarWidthRef.current = config.library.sidebarWidth;
      }
    }
  }, [config.library.sidebarWidth, isDraggingSidebar]);

  const commitSidebarWidth = useCallback(
    (nextWidth: number) => {
      const clamped = Math.min(420, Math.max(74, Math.round(nextWidth)));
      setSidebarWidth(clamped);
      if (clamped >= 150) lastExpandedSidebarWidthRef.current = clamped;
      onUpdateConfig?.((prev) => ({
        ...prev,
        library: { ...prev.library, sidebarWidth: clamped },
      }));
    },
    [onUpdateConfig]
  );

  const toggleSidebarCollapse = () => {
    if (sidebarExpanded) {
      commitSidebarWidth(74);
    } else {
      commitSidebarWidth(Math.max(220, lastExpandedSidebarWidthRef.current));
    }
  };

  const onSidebarDividerPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    setIsDraggingSidebar(true);
    sidebarDragRef.current = { startX: e.clientX, startW: sidebarWidth };
  };

  const onSidebarDividerPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!sidebarDragRef.current) return;
    const raw = sidebarDragRef.current.startW + (e.clientX - sidebarDragRef.current.startX);
    // Snap cleanly to 74px compact icon rail when dragged below 140px (just like Spotify Desktop!)
    const snapped = raw < 140 ? 74 : Math.min(420, Math.max(176, Math.round(raw)));
    setSidebarWidth(snapped);
  };

  const onSidebarDividerPointerUp = () => {
    if (!sidebarDragRef.current) return;
    sidebarDragRef.current = null;
    setIsDraggingSidebar(false);
    commitSidebarWidth(sidebarWidth);
  };

  // Real Spotify Library Data (seeded instantly from stale-while-revalidate libraryCache!)
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [playlists, setPlaylists] = useState<SpotifyPlaylistSummary[]>(() => libraryCache.playlists);
  const [homeFeed, setHomeFeed] = useState<SpotifyHomeFeed | null>(() => libraryCache.homeFeed);
  const [likedSongs, setLikedSongs] = useState<SpotifyTrackItem[]>(() => libraryCache.likedSongs);
  const [savedAlbums, setSavedAlbums] = useState<SpotifyAlbumSummary[]>(
    () => libraryCache.savedAlbums
  );
  const [followedArtists, setFollowedArtists] = useState<SpotifyArtistSummary[]>(
    () => libraryCache.followedArtists
  );
  const [activePlaylist, setActivePlaylist] = useState<SpotifyPlaylistDetail | null>(null);
  const [activeAlbum, setActiveAlbum] = useState<SpotifyAlbumDetail | null>(null);
  const [activeArtist, setActiveArtist] = useState<SpotifyArtistDetail | null>(null);
  const [searchResults, setSearchResults] = useState<SpotifySearchResults | null>(null);
  const [queueState, setQueueState] = useState<SpotifyQueueState>(() => libraryCache.queueState);
  const [nowPlayingArtist, setNowPlayingArtist] = useState<SpotifyArtistDetail | null>(null);
  const [likedIds, setLikedIds] = useState<Set<string>>(() => new Set(libraryCache.likedIds));
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  // Playlist / Folder Create / Edit modal & Right-Click Context Menu states
  const [playlistModal, setPlaylistModal] = useState<
    | null
    | { mode: 'create'; name: string; description: string; isPublic: boolean }
    | { mode: 'edit'; playlistId: string; name: string; description: string }
  >(null);
  const [folderModal, setFolderModal] = useState<{
    id?: string;
    name: string;
    selectedIds: string[];
    filter: string;
  } | null>(null);
  const [dragOverFolderId, setDragOverFolderId] = useState<string | null>(null);
  const [dragOverUnfolder, setDragOverUnfolder] = useState(false);
  const [smartFolderPreview, setSmartFolderPreview] = useState<
    Array<{ id: string; name: string; playlistIds: string[]; enabled: boolean }> | null
  >(null);
  const [addToPlaylistTrack, setAddToPlaylistTrack] = useState<SpotifyTrackItem | null>(null);
  const [ctxMenu, setCtxMenu] = useState<
    | null
    | { x: number; y: number; kind: 'track'; track: SpotifyTrackItem; contextUri?: string }
    | { x: number; y: number; kind: 'playlist'; playlist: SpotifyPlaylistSummary }
  >(null);

  const folders: PlaylistFolder[] = config.library.folders ?? [];
  const updateFolders = useCallback(
    (updater: (prev: PlaylistFolder[]) => PlaylistFolder[]) => {
      onUpdateConfig?.((prev) => ({
        ...prev,
        library: {
          ...prev.library,
          folders: updater(prev.library.folders ?? []),
        },
      }));
    },
    [onUpdateConfig]
  );

  const toggleFolderCollapse = (folderId: string) => {
    updateFolders((prev) =>
      prev.map((f) => (f.id === folderId ? { ...f, collapsed: !f.collapsed } : f))
    );
  };

  const assignPlaylistToFolder = (playlistId: string, targetFolderId: string | null) => {
    updateFolders((prev) =>
      prev.map((f) => {
        const cleaned = f.playlistIds.filter((id) => id !== playlistId);
        if (targetFolderId && f.id === targetFolderId) {
          return { ...f, playlistIds: [...cleaned, playlistId], collapsed: false };
        }
        return { ...f, playlistIds: cleaned };
      })
    );
    showToast(targetFolderId ? 'Moved playlist into folder ♥' : 'Moved playlist to top level');
  };

  const handleLaunchSpotifyDj = async () => {
    const DJ_URI = 'spotify:playlist:37i9dQZF1EYkqdzj48dyYq';
    const res = await getBridge().libraryPlay({ contextUri: DJ_URI });
    if (res.ok) {
      showToast('Started Spotify AI DJ 🎧');
      return;
    }
    // Spotify's public Web API restricts starting the dynamic AI DJ context directly on some accounts;
    // cleanly wake the official Spotify Desktop AI DJ session via deep-link!
    await getBridge().openExternalUrl(DJ_URI);
    showToast('Opening Spotify AI DJ session 🎧');
  };

  // Close context menu on any click
  useEffect(() => {
    if (!ctxMenu) return;
    const dismiss = () => setCtxMenu(null);
    window.addEventListener('click', dismiss);
    return () => window.removeEventListener('click', dismiss);
  }, [ctxMenu]);

  // Spotify Desktop Keyboard Shortcuts (Space, Ctrl+K, Ctrl+Arrows, Ctrl+N, Ctrl+,, Esc)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const inInput =
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable);

      if (e.key === 'Escape') {
        setCtxMenu(null);
        setPlaylistModal(null);
        setFolderModal(null);
        setSmartFolderPreview(null);
        setAddToPlaylistTrack(null);
        setShowLyricsCanvas(false);
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setShowLyricsCanvas(false);
        if (currentRoute.view !== 'search') navigate({ view: 'search' });
        searchInputRef.current?.focus();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key === ',') {
        e.preventDefault();
        void getBridge().openSettingsWindow('library');
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'n') {
        e.preventDefault();
        setPlaylistModal({
          mode: 'create',
          name: 'My Cozy Playlist',
          description: '',
          isPublic: false,
        });
        return;
      }
      if (inInput) return;

      if (e.code === 'Space') {
        e.preventDefault();
        onCommand({ type: 'togglePlayPause' });
      } else if ((e.ctrlKey || e.metaKey) && e.key === 'ArrowRight') {
        e.preventDefault();
        onCommand({ type: 'next' });
      } else if ((e.ctrlKey || e.metaKey) && e.key === 'ArrowLeft') {
        e.preventDefault();
        onCommand({ type: 'previous' });
      } else if ((e.ctrlKey || e.metaKey) && e.key === 'ArrowUp') {
        e.preventDefault();
        onCommand({ type: 'setVolume', volumePercent: Math.min(100, playback.volumePercent + 10) });
      } else if ((e.ctrlKey || e.metaKey) && e.key === 'ArrowDown') {
        e.preventDefault();
        onCommand({ type: 'setVolume', volumePercent: Math.max(0, playback.volumePercent - 10) });
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [currentRoute.view, navigate, onCommand, playback.volumePercent]);

  // Music Video State (zero-duplicate-audio synchronized!)
  const [videoLookup, setVideoLookup] = useState<MusicVideoLookupResult | null>(null);
  const [isVideoActive, setIsVideoActive] = useState(false);
  const [videoExpandedTheater, setVideoExpandedTheater] = useState(false);
  const [videoStartSec, setVideoStartSec] = useState(0);

  // Free window resize drag ref
  const resizeRef = useRef<{ startX: number; startY: number; startW: number; startH: number } | null>(
    null
  );

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((cur) => (cur === msg ? null : cur)), 3200);
  };

  const canQuerySpotifyLibrary = playback.isWebApiAuthenticated && playback.hasLibraryScopes;

  // Load sidebar playlists, saved albums & followed artists when authenticated (cached for 0ms load!)
  const refreshPlaylists = useCallback(async () => {
    if (!canQuerySpotifyLibrary) return;
    const api = getBridge();
    const [plRes, albRes, artRes] = await Promise.all([
      api.libraryGetPlaylists(),
      api.libraryGetSavedAlbums(),
      api.libraryGetFollowedArtists(),
    ]);
    if (plRes.data) {
      libraryCache.playlists = plRes.data;
      setPlaylists(plRes.data);
    }
    if (albRes.data) {
      libraryCache.savedAlbums = albRes.data;
      setSavedAlbums(albRes.data);
    }
    if (artRes.data) {
      libraryCache.followedArtists = artRes.data;
      setFollowedArtists(artRes.data);
    }
  }, [canQuerySpotifyLibrary]);

  useEffect(() => {
    void refreshPlaylists();
  }, [refreshPlaylists, refreshNonce]);

  // Keep playlists, current playlist, liked songs & queue staying updated automatically!
  useEffect(() => {
    if (!canQuerySpotifyLibrary) return;
    const interval = setInterval(() => {
      if (!document.hidden) {
        setRefreshNonce((n) => n + 1);
      }
    }, 30_000);
    const onFocus = () => {
      setRefreshNonce((n) => n + 1);
    };
    window.addEventListener('focus', onFocus);
    return () => {
      clearInterval(interval);
      window.removeEventListener('focus', onFocus);
    };
  }, [canQuerySpotifyLibrary]);

  // Fetch route-specific data with instant stale-while-revalidate cache (0ms view switching!)
  useEffect(() => {
    if (!canQuerySpotifyLibrary) return;
    let active = true;
    setErrorMsg(null);

    // Seed immediately from cache so there is ZERO loading flicker or delay!
    let hadCachedData = false;
    if (currentRoute.view === 'home' && libraryCache.homeFeed) {
      setHomeFeed(libraryCache.homeFeed);
      hadCachedData = true;
    } else if (currentRoute.view === 'liked' && libraryCache.likedSongs.length > 0) {
      setLikedSongs(libraryCache.likedSongs);
      hadCachedData = true;
    } else if (currentRoute.view === 'albums' && libraryCache.savedAlbums.length > 0) {
      setSavedAlbums(libraryCache.savedAlbums);
      hadCachedData = true;
    } else if (currentRoute.view === 'artists' && libraryCache.followedArtists.length > 0) {
      setFollowedArtists(libraryCache.followedArtists);
      hadCachedData = true;
    } else if (currentRoute.view === 'playlist') {
      const cachedPl = libraryCache.playlistDetails.get(currentRoute.id);
      if (cachedPl) {
        setActivePlaylist(cachedPl);
        hadCachedData = true;
      }
    } else if (currentRoute.view === 'album') {
      const cachedAlb = libraryCache.albumDetails.get(currentRoute.id);
      if (cachedAlb) {
        setActiveAlbum(cachedAlb);
        hadCachedData = true;
      }
    } else if (currentRoute.view === 'artist') {
      const cachedArt = libraryCache.artistDetails.get(currentRoute.id);
      if (cachedArt) {
        setActiveArtist(cachedArt);
        hadCachedData = true;
      }
    }

    if (!hadCachedData && refreshNonce === 0) setLoading(true);

    const run = async () => {
      const api = getBridge();
      if (currentRoute.view === 'home') {
        const res = await api.libraryGetHome();
        if (!active) return;
        if (res.data) {
          libraryCache.homeFeed = res.data;
          setHomeFeed(res.data);
          if (res.data.playlists.length > 0) {
            libraryCache.playlists = res.data.playlists;
            setPlaylists(res.data.playlists);
          }
          if (res.data.savedAlbums.length > 0) {
            libraryCache.savedAlbums = res.data.savedAlbums;
            setSavedAlbums(res.data.savedAlbums);
          }
          const liked = new Set<string>();
          [...res.data.recentlyPlayed, ...res.data.topTracks].forEach((t) => {
            if (t.isLiked) liked.add(t.id);
          });
          liked.forEach((id) => libraryCache.likedIds.add(id));
          setLikedIds((prev) => new Set([...prev, ...liked]));
        } else if (res.error) setErrorMsg(res.error);
      } else if (currentRoute.view === 'liked') {
        const res = await api.libraryGetLikedSongs();
        if (!active) return;
        if (res.data) {
          libraryCache.likedSongs = res.data;
          setLikedSongs(res.data);
          res.data.forEach((t) => libraryCache.likedIds.add(t.id));
          setLikedIds((prev) => new Set([...prev, ...res.data!.map((t) => t.id)]));
        } else if (res.error) setErrorMsg(res.error);
      } else if (currentRoute.view === 'albums') {
        const res = await api.libraryGetSavedAlbums();
        if (!active) return;
        if (res.data) {
          libraryCache.savedAlbums = res.data;
          setSavedAlbums(res.data);
        } else if (res.error) setErrorMsg(res.error);
      } else if (currentRoute.view === 'artists') {
        const res = await api.libraryGetFollowedArtists();
        if (!active) return;
        if (res.data) {
          libraryCache.followedArtists = res.data;
          setFollowedArtists(res.data);
        } else if (res.error) setErrorMsg(res.error);
      } else if (currentRoute.view === 'playlist') {
        const res = await api.libraryGetPlaylist(currentRoute.id);
        if (!active) return;
        if (res.data) {
          libraryCache.playlistDetails.set(currentRoute.id, res.data);
          setActivePlaylist(res.data);
          // Sync updated song count back into sidebar playlist summary & cache!
          const updatedCount = res.data.trackCount;
          libraryCache.playlists = libraryCache.playlists.map((p) =>
            p.id === res.data!.id ? { ...p, trackCount: updatedCount } : p
          );
          setPlaylists((prev) =>
            prev.map((p) =>
              p.id === res.data!.id ? { ...p, trackCount: updatedCount } : p
            )
          );
          const liked = new Set<string>();
          res.data.tracks.forEach((t) => {
            if (t.isLiked) liked.add(t.id);
          });
          liked.forEach((id) => libraryCache.likedIds.add(id));
          setLikedIds((prev) => new Set([...prev, ...liked]));
        } else if (res.error) setErrorMsg(res.error);
      } else if (currentRoute.view === 'album') {
        const res = await api.libraryGetAlbum(currentRoute.id);
        if (!active) return;
        if (res.data) {
          libraryCache.albumDetails.set(currentRoute.id, res.data);
          setActiveAlbum(res.data);
        } else if (res.error) setErrorMsg(res.error);
      } else if (currentRoute.view === 'artist') {
        const res = await api.libraryGetArtist(currentRoute.id);
        if (!active) return;
        if (res.data) {
          libraryCache.artistDetails.set(currentRoute.id, res.data);
          setActiveArtist(res.data);
        } else if (res.error) setErrorMsg(res.error);
      }
      if (active) setLoading(false);
    };
    void run();
    return () => {
      active = false;
    };
  }, [canQuerySpotifyLibrary, currentRoute, refreshNonce]);

  // Reset playlist inline filter & restricted tab only when switching playlists
  useEffect(() => {
    setPlaylistFilter('');
    setRestrictedViewTab('embed');
  }, [currentRoute]);

  // Fetch Live Synchronized Lyrics strictly when the track identity changes (never re-fetch on duration jitter!)
  const latestAlbumRef = useRef(playback.album);
  const latestDurationRef = useRef(playback.durationMs);
  latestAlbumRef.current = playback.album;
  latestDurationRef.current = playback.durationMs;

  const lyricsTrackKey =
    playback.title && playback.title !== 'Not Playing'
      ? `${playback.trackId || ''}|${playback.title.trim()}|${playback.artist.trim()}`
      : '';

  useEffect(() => {
    if (!lyricsTrackKey) {
      setLyrics(null);
      setLyricsLoading(false);
      return;
    }
    let active = true;
    setLyricsLoading(true);
    void getBridge()
      .getTrackLyrics({
        trackId: playback.trackId,
        title: playback.title,
        artist: playback.artist,
        album: latestAlbumRef.current,
        durationMs: latestDurationRef.current,
      })
      .then((res) => {
        if (active) {
          setLyrics(res);
          setLyricsLoading(false);
        }
      })
      .catch(() => {
        if (active) setLyricsLoading(false);
      });
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lyricsTrackKey]);

  // Debounced live Spotify Search
  useEffect(() => {
    if (!canQuerySpotifyLibrary || currentRoute.view !== 'search') return;
    const q = searchQuery.trim();
    if (!q) {
      setSearchResults(null);
      return;
    }
    const timer = setTimeout(async () => {
      setLoading(true);
      const res = await getBridge().librarySearch(q);
      if (res.data) setSearchResults(res.data);
      else if (res.error) setErrorMsg(res.error);
      setLoading(false);
    }, 320);
    return () => clearTimeout(timer);
  }, [canQuerySpotifyLibrary, currentRoute.view, searchQuery]);

  // Sync live Queue & Now-Playing Artist info when track changes or library refreshes
  useEffect(() => {
    if (!canQuerySpotifyLibrary) return;
    let active = true;
    const loadSideInfo = async () => {
      const api = getBridge();
      const qRes = await api.libraryGetQueue();
      if (active && qRes.data) {
        libraryCache.queueState = qRes.data;
        setQueueState(qRes.data);
        const cur = qRes.data.currentlyPlaying;
        if (cur?.id && typeof cur.isLiked === 'boolean') {
          if (cur.isLiked) libraryCache.likedIds.add(cur.id);
          else libraryCache.likedIds.delete(cur.id);
          setLikedIds((prev) => {
            const next = new Set(prev);
            if (cur.isLiked) next.add(cur.id);
            else next.delete(cur.id);
            return next;
          });
        }
      }
      if (playback.artistId) {
        const aRes = await api.libraryGetArtist(playback.artistId);
        if (active && aRes.data) setNowPlayingArtist(aRes.data);
      }
    };
    void loadSideInfo();
    return () => {
      active = false;
    };
  }, [canQuerySpotifyLibrary, playback.trackId, playback.artistId, refreshNonce]);

  // Official Music Video lookup on track change (honoring audio-only / video-when-available / ask-before-playing)
  useEffect(() => {
    let active = true;
    setIsVideoActive(false);
    setVideoExpandedTheater(false);

    if (
      !config.library.musicVideoEnabled ||
      config.library.musicVideoPreference === 'audio-only' ||
      !playback.title
    ) {
      setVideoLookup(null);
      return;
    }

    const checkVideo = async () => {
      const res = await getBridge().findMusicVideo({
        trackId: playback.trackId,
        title: playback.title,
        artist: playback.artist,
      });
      if (!active) return;
      setVideoLookup(res);

      if (
        res.available &&
        res.match &&
        config.library.musicVideoPreference === 'video-when-available'
      ) {
        // Pause Spotify audio BEFORE auto-starting YouTube video -> zero duplicate audio!
        const startSec = Math.floor(animState.interpolatedPositionMs / 1000);
        setVideoStartSec(startSec);
        if (playback.isPlaying) {
          onCommand({ type: 'pause' });
        }
        setIsVideoActive(true);
      }
    };
    void checkVideo();
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    playback.trackId,
    playback.title,
    playback.artist,
    config.library.musicVideoEnabled,
    config.library.musicVideoPreference,
  ]);

  const handleActivateVideo = () => {
    if (!videoLookup?.available || !videoLookup.match) return;
    const startSec = Math.floor(animState.interpolatedPositionMs / 1000);
    setVideoStartSec(startSec);
    if (playback.isPlaying) {
      onCommand({ type: 'pause' });
    }
    setIsVideoActive(true);
  };

  const handleSwitchToArtwork = (resumeSec: number) => {
    setIsVideoActive(false);
    setVideoExpandedTheater(false);
    if (resumeSec > 0 && playback.durationMs > 0) {
      onCommand({ type: 'seek', positionMs: Math.round(resumeSec * 1000) });
    }
    onCommand({ type: 'play' });
  };

  const handlePlayPayload = async (payload: {
    contextUri?: string;
    uris?: string[];
    offsetUri?: string;
  }) => {
    const res = await getBridge().libraryPlay(payload);
    if (!res.ok && res.error) {
      showToast(res.error);
    }
  };

  const handleToggleLike = async (trackId: string) => {
    const currentlyLiked = likedIds.has(trackId);
    const res = await getBridge().libraryToggleLike(trackId, !currentlyLiked);
    if (res.ok) {
      setLikedIds((prev) => {
        const next = new Set(prev);
        if (currentlyLiked) {
          next.delete(trackId);
          libraryCache.likedIds.delete(trackId);
        } else {
          next.add(trackId);
          libraryCache.likedIds.add(trackId);
        }
        return next;
      });
      showToast(currentlyLiked ? 'Removed from Liked Songs' : 'Saved to Liked Songs ♥');
      setRefreshNonce((n) => n + 1);
    } else if (res.error) {
      showToast(res.error);
    }
  };

  const handleAddToQueue = async (track: SpotifyTrackItem) => {
    const res = await getBridge().libraryAddToQueue(track.uri);
    if (res.ok) {
      showToast(`Added "${track.name}" to queue`);
      const qRes = await getBridge().libraryGetQueue();
      if (qRes.data) setQueueState(qRes.data);
    } else if (res.error) {
      showToast(res.error);
    }
  };

  const handleSavePlaylistModal = async () => {
    if (!playlistModal) return;
    if (playlistModal.mode === 'create') {
      const res = await getBridge().libraryCreatePlaylist({
        name: playlistModal.name,
        description: playlistModal.description,
        isPublic: playlistModal.isPublic,
      });
      if (res.data) {
        setPlaylists((prev) => [res.data!, ...prev]);
        setPlaylistModal(null);
        navigate({ view: 'playlist', id: res.data.id });
        showToast(`Created "${res.data.name}" ♥`);
      } else if (res.error) {
        showToast(res.error);
      }
    } else {
      const res = await getBridge().libraryUpdatePlaylist({
        playlistId: playlistModal.playlistId,
        name: playlistModal.name,
        description: playlistModal.description,
      });
      if (res.ok) {
        setPlaylistModal(null);
        await refreshPlaylists();
        if (activePlaylist?.id === playlistModal.playlistId) {
          setActivePlaylist({
            ...activePlaylist,
            name: playlistModal.name,
            description: playlistModal.description,
          });
        }
        showToast('Playlist details updated');
      } else if (res.error) {
        showToast(res.error);
      }
    }
  };

  // Free Corner Resize Handler (independent of compact widget aspect lock)
  const onResizePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    resizeRef.current = {
      startX: e.screenX,
      startY: e.screenY,
      startW: window.innerWidth,
      startH: window.innerHeight,
    };
  };

  const onResizePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!resizeRef.current) return;
    const dx = e.screenX - resizeRef.current.startX;
    const dy = e.screenY - resizeRef.current.startY;
    void getBridge().resizeLibraryWindow({
      width: resizeRef.current.startW + dx,
      height: resizeRef.current.startH + dy,
      source,
    });
  };

  const onResizePointerUp = () => {
    resizeRef.current = null;
  };

  const renderTrackTable = (
    tracks: SpotifyTrackItem[],
    contextUri?: string,
    editablePlaylistId?: string
  ) => (
    <div style={{ marginTop: 10 }}>
      {/* Table Header (# | Title | Clock) */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '32px 1fr 78px 54px',
          alignItems: 'center',
          padding: '6px 10px',
          borderBottom: `1.5px solid ${theme.innerBorderColor}`,
          fontSize: 11.5,
          color: textSecondary,
        }}
      >
        <span>#</span>
        <span>Title</span>
        <span style={{ textAlign: 'right' }}>Actions</span>
        <span style={{ textAlign: 'right' }}>◷</span>
      </div>

      {tracks.length === 0 ? (
        <div style={{ padding: '24px 12px', textAlign: 'center', color: textSecondary, fontSize: 13 }}>
          No tracks in this view yet.
        </div>
      ) : (
        tracks.map((track, idx) => {
          const isCurrent = playback.trackId === track.id;
          const isLiked = likedIds.has(track.id) || Boolean(track.isLiked);
          return (
            <div
              key={`${track.id}-${idx}`}
              className="cupid-lib-track-row"
              onContextMenu={(e) => {
                e.preventDefault();
                setCtxMenu({ x: e.clientX, y: e.clientY, kind: 'track', track, contextUri });
              }}
              onDoubleClick={() =>
                void handlePlayPayload(
                  contextUri ? { contextUri, offsetUri: track.uri } : { uris: [track.uri] }
                )
              }
              style={{
                display: 'grid',
                gridTemplateColumns: '32px 1fr 78px 54px',
                alignItems: 'center',
                padding: '6px 10px',
                borderRadius: 8,
                background: isCurrent ? `${theme.accentColor.primary}44` : 'transparent',
                cursor: 'pointer',
              }}
            >
              <button
                type="button"
                title={`Play ${track.name}`}
                onClick={() =>
                  void handlePlayPayload(
                    contextUri ? { contextUri, offsetUri: track.uri } : { uris: [track.uri] }
                  )
                }
                style={{
                  background: 'transparent',
                  border: 'none',
                  color: isCurrent ? theme.accentColor.secondary : textSecondary,
                  fontFamily: "'Silkscreen', monospace",
                  fontSize: 11,
                  textAlign: 'left',
                  cursor: 'pointer',
                  padding: 0,
                }}
              >
                {isCurrent && playback.isPlaying ? (
                  <span className="cupid-eq-bars" aria-label="Playing">
                    <span style={{ background: theme.accentColor.secondary }} />
                    <span style={{ background: theme.accentColor.primary }} />
                    <span style={{ background: theme.accentColor.secondary }} />
                  </span>
                ) : (
                  idx + 1
                )}
              </button>

              <div
                style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}
                onClick={() =>
                  void handlePlayPayload(
                    contextUri ? { contextUri, offsetUri: track.uri } : { uris: [track.uri] }
                  )
                }
              >
                <div
                  style={{
                    width: 36,
                    height: 36,
                    borderRadius: 6,
                    overflow: 'hidden',
                    border: `1.4px solid ${theme.bordersAndOutlines}`,
                    background: '#221726',
                    flexShrink: 0,
                  }}
                >
                  {track.artworkUrl && (
                    <img
                      src={track.artworkUrl}
                      alt=""
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                    />
                  )}
                </div>
                <div style={{ minWidth: 0 }}>
                  <div
                    style={{
                      fontSize: 13.5,
                      fontWeight: isCurrent ? 700 : 600,
                      color: textPrimary,
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                    }}
                  >
                    {track.name}
                  </div>
                  <div
                    style={{
                      fontSize: 11.5,
                      color: textSecondary,
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                    }}
                  >
                    {track.explicit && (
                      <span
                        style={{
                          fontSize: 9,
                          padding: '0 3px',
                          marginRight: 4,
                          borderRadius: 3,
                          border: `1px solid ${theme.innerBorderColor}`,
                        }}
                      >
                        E
                      </span>
                    )}
                    {track.artists.map((a) => a.name).join(', ')}
                  </div>
                </div>
              </div>

              {/* Row Actions: Like, Queue, Add/Remove Playlist */}
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 4 }}>
                <button
                  type="button"
                  title={isLiked ? 'Remove from Liked Songs' : 'Save to Liked Songs'}
                  onClick={() => void handleToggleLike(track.id)}
                  style={{
                    background: 'transparent',
                    border: 'none',
                    color: isLiked ? theme.accentColor.secondary : textSecondary,
                    cursor: 'pointer',
                    fontSize: 13,
                    padding: '2px 3px',
                  }}
                >
                  {isLiked ? '♥' : '♡'}
                </button>
                <button
                  type="button"
                  title="Add to Queue"
                  onClick={() => void handleAddToQueue(track)}
                  style={{
                    background: 'transparent',
                    border: 'none',
                    color: textSecondary,
                    cursor: 'pointer',
                    fontSize: 11,
                    fontFamily: "'Silkscreen', monospace",
                    padding: '2px 3px',
                  }}
                >
                  +Q
                </button>
                <button
                  type="button"
                  title="Add to Playlist"
                  onClick={() => setAddToPlaylistTrack(track)}
                  style={{
                    background: 'transparent',
                    border: 'none',
                    color: textSecondary,
                    cursor: 'pointer',
                    fontSize: 13,
                    padding: '2px 3px',
                  }}
                >
                  +
                </button>
                {editablePlaylistId && (
                  <button
                    type="button"
                    title="Remove from Playlist"
                    onClick={async () => {
                      const res = await getBridge().libraryRemoveTrackFromPlaylist({
                        playlistId: editablePlaylistId,
                        uri: track.uri,
                      });
                      if (res.ok && activePlaylist) {
                        setActivePlaylist({
                          ...activePlaylist,
                          trackCount: Math.max(0, activePlaylist.trackCount - 1),
                          tracks: activePlaylist.tracks.filter((t) => t.uri !== track.uri),
                          totalDurationMs: Math.max(0, activePlaylist.totalDurationMs - track.durationMs),
                        });
                        setRefreshNonce((n) => n + 1);
                        showToast('Removed track from playlist');
                      }
                    }}
                    style={{
                      background: 'transparent',
                      border: 'none',
                      color: textSecondary,
                      cursor: 'pointer',
                      fontSize: 11,
                      padding: '2px 3px',
                    }}
                  >
                    ✕
                  </button>
                )}
              </div>

              <span
                style={{
                  fontSize: 11,
                  fontFamily: "'Silkscreen', monospace",
                  color: textSecondary,
                  textAlign: 'right',
                }}
              >
                {formatTimestampMs(track.durationMs)}
              </span>
            </div>
          );
        })
      )}
    </div>
  );

  const redirectUri = `http://127.0.0.1:${config.spotify.redirectPort}/callback`;

  const handleQuickSpotifySignIn = async (explicitClientId?: string) => {
    const idToUse = (explicitClientId ?? clientIdDraft).trim();
    if (!idToUse) {
      setShowIdSetup(true);
      showToast('Paste your Spotify Client ID first to authorize in your browser ♥');
      return;
    }
    setConnectingSpotify(true);
    onUpdateConfig?.((prev) => ({
      ...prev,
      spotify: { ...prev.spotify, clientId: idToUse },
    }));
    const res = await getBridge().connectSpotifyWebApi(idToUse, config.spotify.redirectPort);
    setConnectingSpotify(false);
    if (res.ok) {
      showToast('Connected to Spotify! Loading your library ♥');
    } else if (res.error) {
      showToast(res.error);
    }
  };

  const renderConnectGate = () => {
    const hasSavedClientId = Boolean(clientIdDraft.trim());
    return (
      <div
        data-testid="library-connect-gate"
        style={{
          margin: '18px auto',
          maxWidth: 486,
          background: shellPlanes.topFace,
          border: `2.2px solid ${theme.bordersAndOutlines}`,
          borderRadius: 16,
          padding: '20px 24px',
          textAlign: 'center',
          boxShadow: `inset 0 2px 0 ${shellPlanes.specular}, 0 4px 0 ${shellPlanes.sideShade}`,
          position: 'relative',
        }}
      >
        {/* Cute Pastel Header Ribbon Pill */}
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
            padding: '3px 12px',
            borderRadius: 12,
            border: `1.5px solid ${theme.bordersAndOutlines}`,
            background: accentPlanes.highlight,
            color: ensureContrastText(theme.primaryText, accentPlanes.highlight),
            fontSize: 11.5,
            fontWeight: 700,
            marginBottom: 10,
          }}
        >
          ✦ Cupid Spotify Library ✦
        </div>

        <div style={{ fontSize: 18, fontWeight: 700, color: textPrimary, marginBottom: 6 }}>
          {playback.isWebApiAuthenticated
            ? 'Refresh Spotify Library Access'
            : 'Sign In to Your Spotify Account'}
        </div>
        <div
          style={{
            fontSize: 12.8,
            color: textSecondary,
            lineHeight: 1.5,
            marginBottom: 14,
          }}
        >
          {hasSavedClientId
            ? 'Click below to approve Spotify access once in your default browser (uses your existing Spotify/Google session, saved encrypted forever).'
            : 'Paste your Spotify Client ID and approve access once in your default browser to unlock your real playlists, Liked Songs, albums, artists, and queue.'}
        </div>

        {/* Primary 1-Click Browser Approval Button when Client ID is ready */}
        {hasSavedClientId && !showIdSetup ? (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
            <button
              type="button"
              data-testid="library-quick-signin-btn"
              disabled={connectingSpotify}
              onClick={() => void handleQuickSpotifySignIn()}
              style={{
                padding: '9px 20px',
                borderRadius: 11,
                border: `2px solid ${theme.bordersAndOutlines}`,
                background: accentPlanes.midFace,
                color: ensureContrastText(theme.primaryText, accentPlanes.midFace),
                boxShadow: `inset 0 1.5px 0 ${accentPlanes.specular}, 0 2.5px 0 ${accentPlanes.sideShade}`,
                fontFamily: 'inherit',
                fontSize: 14,
                fontWeight: 700,
                cursor: connectingSpotify ? 'wait' : 'pointer',
              }}
            >
              {connectingSpotify
                ? 'Waiting for Browser Approval...'
                : '♪ Approve Spotify Access in Browser'}
            </button>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              <button
                type="button"
                onClick={() => setShowIdSetup(true)}
                style={{
                  background: 'transparent',
                  border: 'none',
                  color: textSecondary,
                  fontSize: 11.5,
                  textDecoration: 'underline',
                  cursor: 'pointer',
                  fontFamily: 'inherit',
                }}
              >
                Change App ID
              </button>
              {source === 'integrated' && (
                <button
                  type="button"
                  onClick={() => void getBridge().closeMusicLibrary()}
                  style={{
                    padding: '4px 10px',
                    borderRadius: 8,
                    border: `1.5px solid ${theme.bordersAndOutlines}`,
                    background: btnPlanes.topFace,
                    color: textPrimary,
                    fontFamily: 'inherit',
                    fontSize: 11.5,
                    cursor: 'pointer',
                  }}
                >
                  ◉ Back to Room
                </button>
              )}
            </div>
          </div>
        ) : (
          /* Friendly Inline 1-Time Quick Setup right inside the card (no hunting in Settings!) */
          <div
            style={{
              textAlign: 'left',
              background: shellPlanes.midFace,
              border: `1.6px solid ${theme.innerBorderColor}`,
              borderRadius: 12,
              padding: '12px 14px',
              marginBottom: 12,
            }}
          >
            <div style={{ fontSize: 11.5, color: textSecondary, lineHeight: 1.45, marginBottom: 10 }}>
              Spotify requires a Client ID plus a 1-time approval in your default browser to read
              your personal playlists & Liked Songs (saved encrypted forever after this!).
            </div>

            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 10 }}>
              <button
                type="button"
                data-testid="quick-create-spotify-app-btn"
                onClick={() => {
                  void getBridge().copyTextToClipboard(redirectUri);
                  void getBridge().openExternalUrl('https://developer.spotify.com/dashboard');
                  showToast('Copied Callback URL & opened Spotify Developer Dashboard ♥');
                }}
                style={{
                  flex: 1,
                  padding: '6px 10px',
                  borderRadius: 9,
                  border: `1.8px solid ${theme.bordersAndOutlines}`,
                  background: btnPlanes.topFace,
                  color: textPrimary,
                  boxShadow: `inset 0 1px 0 ${btnPlanes.specular}, 0 2px 0 ${btnPlanes.sideShade}`,
                  fontFamily: 'inherit',
                  fontSize: 12,
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                1. Open Spotify Dev Dashboard (Auto-Copies Callback URL)
              </button>
            </div>

            <div
              style={{
                fontSize: 11,
                color: textSecondary,
                marginBottom: 8,
                fontFamily: "'Consolas', 'Courier New', monospace",
                wordBreak: 'break-all',
                userSelect: 'text',
              }}
            >
              Callback URL: {redirectUri}
            </div>

            <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
              <input
                type="text"
                data-testid="inline-spotify-client-id"
                placeholder="2. Paste Client ID here..."
                value={clientIdDraft}
                onChange={(e) => setClientIdDraft(e.target.value)}
                style={{
                  flex: 1,
                  padding: '7px 10px',
                  borderRadius: 9,
                  border: `1.8px solid ${theme.bordersAndOutlines}`,
                  background: shellPlanes.specular,
                  color: textPrimary,
                  fontFamily: "'Consolas', 'Courier New', monospace",
                  fontSize: 11.5,
                  outline: 'none',
                }}
              />
              <button
                type="button"
                data-testid="inline-spotify-connect-btn"
                disabled={connectingSpotify}
                onClick={() => void handleQuickSpotifySignIn()}
                style={{
                  padding: '7px 14px',
                  borderRadius: 9,
                  border: `1.8px solid ${theme.bordersAndOutlines}`,
                  background: accentPlanes.midFace,
                  color: ensureContrastText(theme.primaryText, accentPlanes.midFace),
                  boxShadow: `inset 0 1px 0 ${accentPlanes.specular}, 0 2px 0 ${accentPlanes.sideShade}`,
                  fontFamily: 'inherit',
                  fontSize: 12.5,
                  fontWeight: 700,
                  cursor: connectingSpotify ? 'wait' : 'pointer',
                  whiteSpace: 'nowrap',
                }}
              >
                {connectingSpotify ? 'Waiting...' : '♪ Approve in Browser'}
              </button>
            </div>
          </div>
        )}

        <div style={{ display: 'flex', justifyContent: 'center', gap: 8, marginTop: 8 }}>
          <button
            type="button"
            data-testid="open-spotify-settings-cta"
            onClick={() => void getBridge().openSettingsWindow('spotify')}
            style={{
              padding: '5px 12px',
              borderRadius: 9,
              border: `1.6px solid ${theme.bordersAndOutlines}`,
              background: btnPlanes.topFace,
              color: textPrimary,
              fontFamily: 'inherit',
              fontSize: 12,
              cursor: 'pointer',
            }}
          >
            ⚙ Advanced Spotify Settings
          </button>
          <button
            type="button"
            onClick={() => void getBridge().openSettingsWindow('library')}
            style={{
              padding: '5px 12px',
              borderRadius: 9,
              border: `1.6px solid ${theme.bordersAndOutlines}`,
              background: btnPlanes.topFace,
              color: textPrimary,
              fontFamily: 'inherit',
              fontSize: 12,
              cursor: 'pointer',
            }}
          >
            ✿ Customize Vines & Decor
          </button>
        </div>
      </div>
    );
  };

  return (
    <div
      data-testid="cupid-library-view"
      className={config.library.enableTransitionAnimations ? 'cupid-view-enter' : undefined}
      style={{
        width: '100vw',
        height: '100vh',
        padding: '17px 20px 15px',
        boxSizing: 'border-box',
        fontFamily: 'var(--cupid-font-family)',
        color: textPrimary,
        userSelect: 'none',
        position: 'relative',
      }}
    >
      {/* Back Layer: Botanical Vines weaving BEHIND the rounded pastel frame */}
      <LibraryDecorationsOverlay
        decorations={decorations}
        theme={theme}
        isNight={isNight}
        layer="back"
      />

      {/* Protruding Cupid Pixel Ribbon Bow at Top Center (Preserving Cupid Player Identity!) */}
      {decorations.laceAndBows && (
      <svg
        width="88"
        height="32"
        viewBox="-44 -16 88 32"
        style={{
          position: 'absolute',
          top: 0,
          left: '50%',
          transform: 'translateX(-50%)',
          zIndex: 22,
          pointerEvents: 'none',
        }}
      >
        <path
          d="M -38,-2 L -34,-2 L -34,-5 L 34,-5 L 34,-2 L 38,-2 L 38,6 L 32,6 L 32,8 L -32,8 L -32,6 L -38,6 Z"
          fill={accentPlanes.highlight}
          stroke={theme.bordersAndOutlines}
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        <path
          d="M -4,3 L -13,15 L -8,14 L -5,18 L -1,6 Z"
          fill={accentPlanes.sideShade}
          stroke={theme.bordersAndOutlines}
          strokeWidth="1.7"
        />
        <path
          d="M 4,3 L 13,15 L 8,14 L 5,18 L 1,6 Z"
          fill={accentPlanes.sideShade}
          stroke={theme.bordersAndOutlines}
          strokeWidth="1.7"
        />
        <path
          d="M -3,-2 C -8,-11 -20,-13 -22,-6 C -24,1 -19,8 -11,6 C -6,5 -3,2 -3,-2 Z"
          fill={theme.accentColor.primary}
          stroke={theme.bordersAndOutlines}
          strokeWidth="1.9"
        />
        <path
          d="M 3,-2 C 8,-11 20,-13 22,-6 C 24,1 19,8 11,6 C 6,5 3,2 3,-2 Z"
          fill={theme.accentColor.primary}
          stroke={theme.bordersAndOutlines}
          strokeWidth="1.9"
        />
        <rect
          x="-5.5"
          y="-5.5"
          width="11"
          height="10"
          rx="3.5"
          fill={accentPlanes.topFace}
          stroke={theme.bordersAndOutlines}
          strokeWidth="1.9"
        />
      </svg>
      )}

      {/* Front Layer: Weaving Over-Frame Vine Segments, Corner Mascot Sticker, Lace Hearts & Sparkles */}
      <LibraryDecorationsOverlay
        decorations={decorations}
        theme={theme}
        isNight={isNight}
        layer="front"
      />

      {/* Main Double-Bordered Rounded Pastel Shell */}
      <div
        style={{
          position: 'relative',
          zIndex: 4,
          width: '100%',
          height: '100%',
          background: fillSpecToCss(theme.widgetBackground),
          border: `2.6px solid ${theme.bordersAndOutlines}`,
          borderRadius: 16,
          boxShadow: `inset 0 2px 0 ${shellPlanes.specular}, 0 10px 28px rgba(0,0,0,0.3)`,
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
        }}
      >
        {/* Decorative Inset Double Trim */}
        <div
          style={{
            position: 'absolute',
            inset: 5,
            border: `1.5px solid ${theme.innerBorderColor}`,
            borderRadius: 12,
            pointerEvents: 'none',
            zIndex: 5,
          }}
        />

        {/* Delicate Scalloped Lace Trim underneath Header */}
        {decorations.laceAndBows && (
          <div
            style={{
              position: 'absolute',
              top: 47,
              left: 10,
              right: 10,
              height: 6,
              pointerEvents: 'none',
              zIndex: 7,
              opacity: 0.72,
              backgroundImage: `radial-gradient(circle at 6px 0px, ${theme.accentColor.primary} 4px, transparent 4.6px)`,
              backgroundSize: '12px 6px',
              backgroundRepeat: 'repeat-x',
            }}
          />
        )}

        {/* ============================================================
            1. TOP NAVIGATION & WINDOW BAR (Reference Pastel Header + Cupid Controls)
           ============================================================ */}
        <div
          style={
            {
              height: 48,
              padding: '8px 14px 6px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 10,
              borderBottom: `1.8px solid ${theme.innerBorderColor}`,
              WebkitAppRegion: 'drag',
              zIndex: 6,
            } as React.CSSProperties
          }
        >
          {/* Left Nav: Back/Fwd, Return to Record Player (or Dock controls), Home, Search */}
          <div
            style={
              {
                display: 'flex',
                alignItems: 'center',
                gap: 7,
                WebkitAppRegion: 'no-drag',
              } as React.CSSProperties
            }
          >
            {source === 'integrated' ? (
              <button
                type="button"
                data-testid="return-to-room-btn"
                title="Return to Record Player Room"
                onClick={() => void getBridge().closeMusicLibrary()}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 5,
                  padding: '4px 10px',
                  borderRadius: 9,
                  border: `1.8px solid ${theme.bordersAndOutlines}`,
                  background: accentPlanes.midFace,
                  color: ensureContrastText(theme.primaryText, accentPlanes.midFace),
                  fontFamily: 'inherit',
                  fontSize: 12.5,
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                ◉ Room
              </button>
            ) : (
              <div style={{ display: 'flex', gap: 5 }}>
                {libraryWindowState.isDocked ? (
                  <>
                    <button
                      type="button"
                      title="Collapse Side Panel"
                      data-testid="dock-collapse-btn"
                      onClick={() => void getBridge().toggleDockedCollapse()}
                      style={{
                        padding: '4px 8px',
                        borderRadius: 7,
                        border: `1.6px solid ${theme.bordersAndOutlines}`,
                        background: btnPlanes.topFace,
                        color: textPrimary,
                        fontFamily: 'inherit',
                        fontSize: 12,
                        cursor: 'pointer',
                      }}
                    >
                      {libraryWindowState.dockSide === 'left' ? '◂ Hide' : 'Hide ▸'}
                    </button>
                    <button
                      type="button"
                      title="Detach Panel to Float Freely"
                      data-testid="dock-detach-btn"
                      onClick={() => void getBridge().detachDockedLibrary()}
                      style={{
                        padding: '4px 8px',
                        borderRadius: 7,
                        border: `1.6px solid ${theme.bordersAndOutlines}`,
                        background: btnPlanes.topFace,
                        color: textPrimary,
                        fontFamily: 'inherit',
                        fontSize: 12,
                        cursor: 'pointer',
                      }}
                    >
                      Detach
                    </button>
                  </>
                ) : (
                  config.library.displayMode === 'docked' && (
                    <button
                      type="button"
                      title="Re-dock Side Panel to Record Player"
                      data-testid="dock-redock-btn"
                      onClick={() => void getBridge().redockLibrary()}
                      style={{
                        padding: '4px 8px',
                        borderRadius: 7,
                        border: `1.6px solid ${theme.bordersAndOutlines}`,
                        background: accentPlanes.midFace,
                        color: ensureContrastText(theme.primaryText, accentPlanes.midFace),
                        fontFamily: 'inherit',
                        fontSize: 12,
                        cursor: 'pointer',
                      }}
                    >
                      Dock
                    </button>
                  )
                )}
              </div>
            )}

            <button
              type="button"
              disabled={histIdx <= 0}
              onClick={() => setHistIdx((i) => Math.max(0, i - 1))}
              style={{
                background: 'transparent',
                border: 'none',
                color: textPrimary,
                opacity: histIdx <= 0 ? 0.35 : 1,
                fontSize: 16,
                cursor: histIdx > 0 ? 'pointer' : 'default',
                padding: '2px 4px',
              }}
            >
              ‹
            </button>
            <button
              type="button"
              disabled={histIdx >= history.length - 1}
              onClick={() => setHistIdx((i) => Math.min(history.length - 1, i + 1))}
              style={{
                background: 'transparent',
                border: 'none',
                color: textPrimary,
                opacity: histIdx >= history.length - 1 ? 0.35 : 1,
                fontSize: 16,
                cursor: histIdx < history.length - 1 ? 'pointer' : 'default',
                padding: '2px 4px',
              }}
            >
              ›
            </button>

            <button
              type="button"
              data-testid="lib-nav-home"
              title="Home"
              onClick={() => {
                setShowLyricsCanvas(false);
                navigate({ view: 'home' });
              }}
              style={{
                padding: '4px 10px',
                borderRadius: 16,
                border: `1.6px solid ${
                  currentRoute.view === 'home' && !showLyricsCanvas
                    ? theme.bordersAndOutlines
                    : theme.innerBorderColor
                }`,
                background:
                  currentRoute.view === 'home' && !showLyricsCanvas
                    ? accentPlanes.midFace
                    : shellPlanes.specular,
                color: textPrimary,
                fontFamily: 'inherit',
                fontSize: 13,
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              ⌂ Home
            </button>

            {/* Spotify-Style Wide Center Search Pill */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                background: shellPlanes.specular,
                border: `1.7px solid ${theme.bordersAndOutlines}`,
                borderRadius: 18,
                padding: '4px 12px',
                width: 'clamp(190px, 28vw, 310px)',
              }}
            >
              <span style={{ fontSize: 13 }}>⌕</span>
              <input
                ref={searchInputRef}
                type="text"
                data-testid="library-search-input"
                placeholder="What do you want to play? (Ctrl+K)"
                value={searchQuery}
                onFocus={() => {
                  setShowLyricsCanvas(false);
                  if (currentRoute.view !== 'search') navigate({ view: 'search' });
                }}
                onChange={(e) => {
                  setShowLyricsCanvas(false);
                  setSearchQuery(e.target.value);
                  if (currentRoute.view !== 'search') navigate({ view: 'search' });
                }}
                style={{
                  border: 'none',
                  outline: 'none',
                  background: 'transparent',
                  color: textPrimary,
                  fontFamily: 'inherit',
                  fontSize: 12.5,
                  width: '100%',
                }}
              />
              {searchQuery && (
                <button
                  type="button"
                  title="Clear search"
                  onClick={() => setSearchQuery('')}
                  style={{
                    background: 'transparent',
                    border: 'none',
                    color: textSecondary,
                    cursor: 'pointer',
                    fontSize: 12,
                    padding: 0,
                  }}
                >
                  ✕
                </button>
              )}
            </div>
          </div>

          {/* Right Bar: Toast, Refresh Sync, Profile Avatar, Settings Gear (`⚙`), and Window Buttons `[_][□][×]` */}
          <div
            style={
              {
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                WebkitAppRegion: 'no-drag',
              } as React.CSSProperties
            }
          >
            {toast && (
              <span
                style={{
                  fontSize: 11.5,
                  padding: '3px 8px',
                  borderRadius: 7,
                  background: accentPlanes.midFace,
                  color: ensureContrastText(theme.primaryText, accentPlanes.midFace),
                  border: `1.4px solid ${theme.bordersAndOutlines}`,
                }}
              >
                {toast}
              </span>
            )}

            {canQuerySpotifyLibrary && (
              <button
                type="button"
                title="Refresh Library & Playlists Now"
                data-testid="library-refresh-btn"
                onClick={() => {
                  setRefreshNonce((n) => n + 1);
                  showToast('Synced latest Spotify playlists & queue ♥');
                }}
                style={{
                  background: btnPlanes.topFace,
                  border: `1.5px solid ${theme.bordersAndOutlines}`,
                  borderRadius: 7,
                  color: textPrimary,
                  cursor: 'pointer',
                  fontSize: 12.5,
                  padding: '2px 7px',
                  fontFamily: 'inherit',
                }}
              >
                ↻
              </button>
            )}

            {homeFeed?.profile && (
              <div
                title={`${homeFeed.profile.displayName} (${homeFeed.profile.product})`}
                style={{
                  width: 26,
                  height: 26,
                  borderRadius: '50%',
                  overflow: 'hidden',
                  border: `1.8px solid ${theme.bordersAndOutlines}`,
                  background: accentPlanes.topFace,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: 12,
                }}
              >
                {homeFeed.profile.avatarUrl ? (
                  <img
                    src={homeFeed.profile.avatarUrl}
                    alt=""
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                  />
                ) : (
                  homeFeed.profile.displayName.slice(0, 1).toUpperCase()
                )}
              </div>
            )}

            {/* Existing Settings Gear — Always Visible & Functional! */}
            <button
              type="button"
              title="Open Cupid Player Settings Studio"
              data-testid="library-settings-gear-btn"
              onClick={() => void getBridge().openSettingsWindow('library')}
              style={{
                background: 'transparent',
                border: 'none',
                cursor: 'pointer',
                padding: 2,
                display: 'flex',
                alignItems: 'center',
              }}
            >
              <svg width="20" height="20" viewBox="-10 -10 20 20">
                <g fill={textPrimary}>
                  {[0, 45, 90, 135].map((deg) => (
                    <rect
                      key={deg}
                      x="-1.8"
                      y="-8.8"
                      width="3.6"
                      height="17.6"
                      rx="0.9"
                      transform={`rotate(${deg})`}
                    />
                  ))}
                  <circle cx="0" cy="0" r="6.2" />
                </g>
                <circle cx="0" cy="0" r="2.75" fill={theme.widgetBackground.primary} />
              </svg>
            </button>

            {/* Custom Beveled Window Buttons */}
            {(
              [
                ['minimize', '—', 'Minimize'],
                ['toggleMaximize', '□', 'Maximize / Restore'],
                ['close', '×', source === 'integrated' ? 'Return to Room' : 'Close Library'],
              ] as const
            ).map(([act, glyph, lbl]) => (
              <button
                key={act}
                type="button"
                title={lbl}
                onClick={() => void getBridge().libraryWindowAction(act, source)}
                style={{
                  width: 24,
                  height: 22,
                  borderRadius: 4,
                  border: `1.6px solid ${theme.bordersAndOutlines}`,
                  background: btnPlanes.topFace,
                  color: textPrimary,
                  boxShadow: `inset 0 1px 0 ${btnPlanes.specular}, 0 1.5px 0 ${btnPlanes.sideShade}`,
                  cursor: 'pointer',
                  fontSize: 12,
                  fontWeight: 700,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  padding: 0,
                }}
              >
                {glyph}
              </button>
            ))}
          </div>
        </div>

        {/* ============================================================
            2. THREE-COLUMN LIBRARY BODY (Draggable Left Library | Center Browser | Right Now-Playing)
           ============================================================ */}
        <div style={{ flex: 1, display: 'flex', minHeight: 0, position: 'relative' }}>
          {/* LEFT SIDEBAR: Draggable Resizable "Your Library" Panel (74px Compact Rail <-> 420px Wide!) */}
          <div
            className="cupid-scroll-pane"
            data-testid="library-sidebar"
            style={{
              width: sidebarWidth,
              flexShrink: 0,
              background: shellPlanes.midFace,
              padding: sidebarExpanded ? '10px 10px 14px' : '10px 8px 14px',
              overflowY: 'auto',
              overflowX: 'hidden',
              display: 'flex',
              flexDirection: 'column',
              alignItems: sidebarExpanded ? 'stretch' : 'center',
              gap: 7,
              transition:
                !isDraggingSidebar && config.library.enableTransitionAnimations
                  ? 'width 150ms ease'
                  : undefined,
            }}
          >
            {/* Header Row: Collapse/Expand ("Your Library") + "+ Create" Button */}
            <div
              style={{
                display: 'flex',
                flexDirection: sidebarExpanded ? 'row' : 'column',
                alignItems: 'center',
                justifyContent: sidebarExpanded ? 'space-between' : 'center',
                gap: 6,
                marginBottom: 2,
              }}
            >
              <button
                type="button"
                data-testid="sidebar-toggle-btn"
                title={sidebarExpanded ? 'Collapse Your Library' : 'Expand Your Library'}
                onClick={toggleSidebarCollapse}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  background: btnPlanes.topFace,
                  color: textPrimary,
                  border: `1.6px solid ${theme.bordersAndOutlines}`,
                  borderRadius: 8,
                  padding: sidebarExpanded ? '4px 9px' : '4px 8px',
                  fontSize: 12,
                  fontWeight: 700,
                  fontFamily: sidebarExpanded ? 'inherit' : "'Silkscreen', monospace",
                  cursor: 'pointer',
                }}
              >
                <span style={{ fontFamily: "'Silkscreen', monospace", fontSize: 11 }}>||D</span>
                {sidebarExpanded && <span>Your Library</span>}
              </button>
              <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                {sidebarExpanded && (
                  <button
                    type="button"
                    title="Create & Organize Playlist Folder"
                    data-testid="create-folder-btn"
                    onClick={() =>
                      setFolderModal({ name: '', selectedIds: [], filter: '' })
                    }
                    style={{
                      background: btnPlanes.topFace,
                      color: textPrimary,
                      border: `1.6px solid ${theme.bordersAndOutlines}`,
                      borderRadius: 14,
                      padding: '4px 8px',
                      height: 26,
                      fontSize: 11.5,
                      fontWeight: 700,
                      fontFamily: 'inherit',
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      whiteSpace: 'nowrap',
                      flexShrink: 0,
                    }}
                  >
                    <ThemedFolderIcon theme={theme} size={17} plus />
                  </button>
                )}
                <button
                  type="button"
                  title="Create New Playlist (Ctrl+N)"
                  data-testid="create-playlist-btn"
                  onClick={() =>
                    setPlaylistModal({
                      mode: 'create',
                      name: 'My Cozy Playlist',
                      description: '',
                      isPublic: false,
                    })
                  }
                  style={{
                    background: accentPlanes.midFace,
                    color: ensureContrastText(theme.primaryText, accentPlanes.midFace),
                    border: `1.6px solid ${theme.bordersAndOutlines}`,
                    borderRadius: 14,
                    padding: sidebarExpanded ? '4px 10px' : '2px 0',
                    width: sidebarExpanded ? 'auto' : 34,
                    height: 26,
                    fontSize: sidebarExpanded ? 12 : 16,
                    fontWeight: 700,
                    fontFamily: 'inherit',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 4,
                  }}
                >
                  <span>+</span>
                  {sidebarExpanded && <span>Create</span>}
                </button>
              </div>
            </div>

            {/* Expanded Spotify-Style Filter Chips & Inline Search + Sort */}
            {sidebarExpanded && (
              <>
                <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
                  {(
                    [
                      ['folders', 'Folders'],
                      ['playlists', 'Playlists'],
                      ['albums', 'Albums'],
                      ['artists', 'Artists'],
                    ] as const
                  ).map(([chip, lbl]) => {
                    const active = sidebarFilter === chip;
                    return (
                      <button
                        key={chip}
                        type="button"
                        data-testid={`sidebar-chip-${chip}`}
                        onClick={() => setSidebarFilter(active ? 'all' : chip)}
                        style={{
                          padding: '3px 9px',
                          borderRadius: 12,
                          border: `1.4px solid ${theme.bordersAndOutlines}`,
                          background: active ? accentPlanes.midFace : shellPlanes.topFace,
                          color: textPrimary,
                          fontFamily: 'inherit',
                          fontSize: 11.5,
                          fontWeight: 600,
                          cursor: 'pointer',
                        }}
                      >
                        {lbl}
                      </button>
                    );
                  })}
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <div
                    style={{
                      flex: 1,
                      display: 'flex',
                      alignItems: 'center',
                      gap: 5,
                      padding: '3px 8px',
                      borderRadius: 8,
                      border: `1.4px solid ${theme.innerBorderColor}`,
                      background: shellPlanes.specular,
                    }}
                  >
                    <span style={{ fontSize: 11, color: textSecondary }}>⌕</span>
                    <input
                      type="text"
                      placeholder="Filter library..."
                      value={sidebarQuery}
                      onChange={(e) => setSidebarQuery(e.target.value)}
                      style={{
                        border: 'none',
                        outline: 'none',
                        background: 'transparent',
                        color: textPrimary,
                        fontFamily: 'inherit',
                        fontSize: 11.5,
                        width: '100%',
                      }}
                    />
                  </div>
                  <button
                    type="button"
                    title="Toggle Sort Order"
                    onClick={() => setSidebarSort((s) => (s === 'recents' ? 'alpha' : 'recents'))}
                    style={{
                      background: 'transparent',
                      border: 'none',
                      color: textSecondary,
                      fontFamily: 'inherit',
                      fontSize: 11,
                      cursor: 'pointer',
                      whiteSpace: 'nowrap',
                      padding: '2px 4px',
                    }}
                  >
                    {sidebarSort === 'recents' ? 'Recents ☰' : 'A–Z ☰'}
                  </button>
                </div>
              </>
            )}

            {/* Pinned Liked Songs Entry (Exact Spotify Pin!) */}
            {(sidebarFilter === 'all' || sidebarFilter === 'playlists') && (
              <button
                type="button"
                title="Liked Songs"
                onClick={() => {
                  setShowLyricsCanvas(false);
                  navigate({ view: 'liked' });
                }}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: sidebarExpanded ? 'flex-start' : 'center',
                  gap: 9,
                  padding: sidebarExpanded ? '5px 7px' : 0,
                  width: sidebarExpanded ? '100%' : 48,
                  height: 48,
                  borderRadius: 9,
                  border: `2px solid ${
                    currentRoute.view === 'liked' ? theme.bordersAndOutlines : theme.innerBorderColor
                  }`,
                  background: currentRoute.view === 'liked' ? accentPlanes.midFace : shellPlanes.topFace,
                  color: textPrimary,
                  fontFamily: 'inherit',
                  textAlign: 'left',
                  cursor: 'pointer',
                  flexShrink: 0,
                }}
              >
                <div
                  style={{
                    width: sidebarExpanded ? 36 : '100%',
                    height: sidebarExpanded ? 36 : '100%',
                    borderRadius: 6,
                    background: `linear-gradient(135deg, ${theme.accentColor.secondary}, ${theme.accentColor.primary})`,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: 17,
                    flexShrink: 0,
                    color: '#FFFFFF',
                  }}
                >
                  ♥
                </div>
                {sidebarExpanded && (
                  <div style={{ minWidth: 0 }}>
                    <div
                      style={{
                        fontSize: 12.5,
                        fontWeight: 700,
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                      }}
                    >
                      Liked Songs
                    </div>
                    <div style={{ fontSize: 10.5, color: textSecondary }}>
                      📌 Playlist •{' '}
                      {homeFeed?.likedSongsTotal ?? (likedSongs.length || 'Saved')} songs
                    </div>
                  </div>
                )}
              </button>
            )}

            {/* Pinned Spotify AI DJ Launcher (Matching User's Spotify Screenshot!) */}
            {(sidebarFilter === 'all' || sidebarFilter === 'playlists') && (
              <button
                type="button"
                data-testid="sidebar-spotify-dj-btn"
                title="Start Spotify AI DJ Session"
                onClick={() => void handleLaunchSpotifyDj()}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: sidebarExpanded ? 'flex-start' : 'center',
                  gap: 9,
                  padding: sidebarExpanded ? '5px 7px' : 0,
                  width: sidebarExpanded ? '100%' : 48,
                  height: 48,
                  borderRadius: 9,
                  border: `2px solid ${theme.innerBorderColor}`,
                  background: shellPlanes.topFace,
                  color: textPrimary,
                  fontFamily: 'inherit',
                  textAlign: 'left',
                  cursor: 'pointer',
                  flexShrink: 0,
                }}
              >
                <div
                  style={{
                    width: sidebarExpanded ? 36 : '100%',
                    height: sidebarExpanded ? 36 : '100%',
                    borderRadius: 6,
                    background: `radial-gradient(circle at 50% 50%, #44E584 0%, #1F9CE4 64%, #1A4D8F 100%)`,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: 13,
                    fontWeight: 800,
                    flexShrink: 0,
                    color: '#FFFFFF',
                    fontFamily: "'Silkscreen', monospace",
                  }}
                >
                  DJ
                </div>
                {sidebarExpanded && (
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: 12.5, fontWeight: 700 }}>DJ</div>
                    <div style={{ fontSize: 10.5, color: textSecondary }}>
                      📌 Click to start AI DJ
                    </div>
                  </div>
                )}
              </button>
            )}

            {/* Empty-Folders Smart Organizer Prompt (1-Click Auto-Group or Custom Folder!) */}
            {sidebarExpanded &&
              (sidebarFilter === 'all' ||
                sidebarFilter === 'folders' ||
                sidebarFilter === 'playlists') &&
              folders.length === 0 &&
              playlists.length > 0 && (
                <div
                  data-testid="empty-folders-prompt-card"
                  style={{
                    padding: '9px 10px',
                    borderRadius: 10,
                    border: `1.6px dashed ${theme.bordersAndOutlines}`,
                    background: shellPlanes.topFace,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 6,
                    flexShrink: 0,
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 5,
                      fontSize: 11.8,
                      fontWeight: 700,
                      color: textPrimary,
                    }}
                  >
                    <ThemedFolderIcon theme={theme} size={16} />
                    <span>Organize into Folders</span>
                  </div>
                  <div style={{ fontSize: 10.5, color: textSecondary, lineHeight: 1.35 }}>
                    Spotify's API hides desktop folders — group your {playlists.length} playlists in
                    1 click:
                  </div>
                  <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      data-testid="smart-group-folders-btn"
                      onClick={() => {
                        const suggested = suggestSmartFolders(playlists);
                        setSmartFolderPreview(
                          suggested.map((f) => ({
                            id: f.id,
                            name: f.name,
                            playlistIds: f.playlistIds,
                            enabled: true,
                          }))
                        );
                      }}
                      style={{
                        flex: 1,
                        padding: '4px 8px',
                        borderRadius: 8,
                        border: `1.5px solid ${theme.bordersAndOutlines}`,
                        background: accentPlanes.midFace,
                        color: ensureContrastText(theme.primaryText, accentPlanes.midFace),
                        fontFamily: 'inherit',
                        fontSize: 11,
                        fontWeight: 700,
                        cursor: 'pointer',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      ✨ Auto-Group
                    </button>
                    <button
                      type="button"
                      onClick={() => setFolderModal({ name: '', selectedIds: [], filter: '' })}
                      style={{
                        padding: '4px 8px',
                        borderRadius: 8,
                        border: `1.5px solid ${theme.bordersAndOutlines}`,
                        background: btnPlanes.topFace,
                        color: textPrimary,
                        fontFamily: 'inherit',
                        fontSize: 11,
                        fontWeight: 600,
                        cursor: 'pointer',
                        whiteSpace: 'nowrap',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 4,
                      }}
                    >
                      <ThemedFolderIcon theme={theme} size={14} plus />
                      <span>Custom</span>
                    </button>
                  </div>
                </div>
              )}

            {/* Folders Tab Quick Actions Bar when folders already exist */}
            {sidebarExpanded && sidebarFilter === 'folders' && folders.length > 0 && (
              <div style={{ display: 'flex', gap: 5, flexShrink: 0 }}>
                <button
                  type="button"
                  onClick={() => setFolderModal({ name: '', selectedIds: [], filter: '' })}
                  style={{
                    flex: 1,
                    padding: '4px 8px',
                    borderRadius: 8,
                    border: `1.5px solid ${theme.bordersAndOutlines}`,
                    background: btnPlanes.topFace,
                    color: textPrimary,
                    fontFamily: 'inherit',
                    fontSize: 11,
                    fontWeight: 700,
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 4,
                  }}
                >
                  <ThemedFolderIcon theme={theme} size={14} plus />
                  <span>New Folder</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const suggested = suggestSmartFolders(playlists);
                    setSmartFolderPreview(
                      suggested.map((f) => ({
                        id: f.id,
                        name: f.name,
                        playlistIds: f.playlistIds,
                        enabled: true,
                      }))
                    );
                  }}
                  style={{
                    padding: '4px 8px',
                    borderRadius: 8,
                    border: `1.5px solid ${theme.bordersAndOutlines}`,
                    background: accentPlanes.midFace,
                    color: ensureContrastText(theme.primaryText, accentPlanes.midFace),
                    fontFamily: 'inherit',
                    fontSize: 11,
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  ✨ Smart Group
                </button>
              </div>
            )}

            {/* Collapsible User Playlist Folders (Drag & drop playlists in/out or click Edit!) */}
            {(sidebarFilter === 'all' ||
              sidebarFilter === 'folders' ||
              sidebarFilter === 'playlists') &&
              folders.map((folder) => {
                const folderPlaylists = playlists.filter((pl) =>
                  folder.playlistIds.includes(pl.id)
                );
                return (
                  <div
                    key={folder.id}
                    onDragOver={(e) => {
                      e.preventDefault();
                      if (dragOverFolderId !== folder.id) setDragOverFolderId(folder.id);
                    }}
                    onDragLeave={() => {
                      if (dragOverFolderId === folder.id) setDragOverFolderId(null);
                    }}
                    onDrop={(e) => {
                      e.preventDefault();
                      setDragOverFolderId(null);
                      const droppedPlId = e.dataTransfer.getData('text/cupid-playlist-id');
                      if (droppedPlId) assignPlaylistToFolder(droppedPlId, folder.id);
                    }}
                    style={{ width: sidebarExpanded ? '100%' : 48, flexShrink: 0 }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 3 }}>
                      <button
                        type="button"
                        data-testid={`folder-row-${folder.id}`}
                        title={`${folder.name} (${folderPlaylists.length} playlists) — Drag playlists here!`}
                        onClick={() => toggleFolderCollapse(folder.id)}
                        style={{
                          flex: 1,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: sidebarExpanded ? 'space-between' : 'center',
                          gap: 8,
                          padding: sidebarExpanded ? '5px 7px' : 0,
                          width: sidebarExpanded ? '100%' : 48,
                          height: 44,
                          borderRadius: 9,
                          border: `2px solid ${
                            dragOverFolderId === folder.id
                              ? theme.bordersAndOutlines
                              : theme.innerBorderColor
                          }`,
                          background:
                            dragOverFolderId === folder.id
                              ? accentPlanes.midFace
                              : shellPlanes.topFace,
                          color: textPrimary,
                          fontFamily: 'inherit',
                          textAlign: 'left',
                          cursor: 'pointer',
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
                          <ThemedFolderIcon theme={theme} size={22} open={!folder.collapsed} />
                          {sidebarExpanded && (
                            <div style={{ minWidth: 0 }}>
                              <div
                                style={{
                                  fontSize: 12.5,
                                  fontWeight: 700,
                                  whiteSpace: 'nowrap',
                                  overflow: 'hidden',
                                  textOverflow: 'ellipsis',
                                }}
                              >
                                {folder.name}
                              </div>
                              <div style={{ fontSize: 10, color: textSecondary }}>
                                {folderPlaylists.length} playlists
                              </div>
                            </div>
                          )}
                        </div>
                        {sidebarExpanded && (
                          <span style={{ fontSize: 11, color: textSecondary }}>
                            {folder.collapsed ? '▸' : '▾'}
                          </span>
                        )}
                      </button>
                      {sidebarExpanded && (
                        <>
                          <button
                            type="button"
                            title="Edit Folder & Add Multiple Playlists"
                            onClick={() =>
                              setFolderModal({
                                id: folder.id,
                                name: folder.name,
                                selectedIds: [...folder.playlistIds],
                                filter: '',
                              })
                            }
                            style={{
                              background: 'transparent',
                              border: 'none',
                              color: textSecondary,
                              cursor: 'pointer',
                              fontSize: 11.5,
                              padding: '2px 3px',
                            }}
                          >
                            ✎
                          </button>
                          <button
                            type="button"
                            title="Delete Folder (keeps playlists safe)"
                            onClick={() =>
                              updateFolders((prev) => prev.filter((f) => f.id !== folder.id))
                            }
                            style={{
                              background: 'transparent',
                              border: 'none',
                              color: textSecondary,
                              cursor: 'pointer',
                              fontSize: 11,
                              padding: '2px 3px',
                            }}
                          >
                            ✕
                          </button>
                        </>
                      )}
                    </div>

                    {sidebarExpanded && !folder.collapsed && folderPlaylists.length > 0 && (
                      <div
                        style={{
                          marginLeft: 12,
                          marginTop: 4,
                          paddingLeft: 8,
                          borderLeft: `1.6px solid ${theme.innerBorderColor}`,
                          display: 'flex',
                          flexDirection: 'column',
                          gap: 4,
                        }}
                      >
                        {folderPlaylists.map((pl) => {
                          const active = currentRoute.view === 'playlist' && currentRoute.id === pl.id;
                          return (
                            <button
                              key={`f-${folder.id}-${pl.id}`}
                              type="button"
                              draggable
                              onDragStart={(e) => {
                                e.dataTransfer.setData('text/cupid-playlist-id', pl.id);
                                e.dataTransfer.effectAllowed = 'move';
                              }}
                              title={`${pl.name} — Drag onto another folder or Loose Playlists`}
                              onContextMenu={(e) => {
                                e.preventDefault();
                                setCtxMenu({ x: e.clientX, y: e.clientY, kind: 'playlist', playlist: pl });
                              }}
                              onClick={() => {
                                setShowLyricsCanvas(false);
                                navigate({ view: 'playlist', id: pl.id });
                              }}
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: 7,
                                padding: '4px 6px',
                                borderRadius: 8,
                                border: `1.5px solid ${
                                  active ? theme.bordersAndOutlines : theme.innerBorderColor
                                }`,
                                background: active ? accentPlanes.topFace : shellPlanes.specular,
                                color: textPrimary,
                                fontFamily: 'inherit',
                                textAlign: 'left',
                                cursor: 'pointer',
                              }}
                            >
                              <div
                                style={{
                                  width: 30,
                                  height: 30,
                                  borderRadius: 5,
                                  overflow: 'hidden',
                                  flexShrink: 0,
                                  background: shellPlanes.sideShade,
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                }}
                              >
                                {pl.artworkUrl ? (
                                  <img src={pl.artworkUrl} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                ) : (
                                  <span style={{ fontSize: 13 }}>♪</span>
                                )}
                              </div>
                              <div style={{ minWidth: 0, flex: 1 }}>
                                <div style={{ fontSize: 11.8, fontWeight: 700, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                  {pl.name}
                                </div>
                                <div style={{ fontSize: 10, color: textSecondary }}>
                                  {pl.trackCount > 0 ? `${pl.trackCount} songs` : pl.ownerName}
                                </div>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}

            {/* Compact Mode Quick Shortcuts for Albums & Artists */}
            {!sidebarExpanded &&
              (
                [
                  { view: 'albums' as const, icon: '◉', label: 'Saved Albums' },
                  { view: 'artists' as const, icon: '★', label: 'Followed Artists' },
                ] as const
              ).map((item) => {
                const active = currentRoute.view === item.view;
                return (
                  <button
                    key={item.view}
                    type="button"
                    title={item.label}
                    onClick={() => {
                      setShowLyricsCanvas(false);
                      navigate({ view: item.view });
                    }}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      width: 48,
                      height: 44,
                      borderRadius: 9,
                      border: `2px solid ${
                        active ? theme.bordersAndOutlines : theme.innerBorderColor
                      }`,
                      background: active ? accentPlanes.midFace : shellPlanes.topFace,
                      color: textPrimary,
                      fontSize: 17,
                      cursor: 'pointer',
                      flexShrink: 0,
                    }}
                  >
                    {item.icon}
                  </button>
                );
              })}

            {/* Divider / Drop-to-Unfolder Target for dragging playlists OUT of folders */}
            {sidebarExpanded &&
            folders.length > 0 &&
            (sidebarFilter === 'all' || sidebarFilter === 'playlists') ? (
              <div
                data-testid="loose-playlists-dropzone"
                onDragOver={(e) => {
                  e.preventDefault();
                  if (!dragOverUnfolder) setDragOverUnfolder(true);
                }}
                onDragLeave={() => setDragOverUnfolder(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragOverUnfolder(false);
                  const droppedPlId = e.dataTransfer.getData('text/cupid-playlist-id');
                  if (droppedPlId) assignPlaylistToFolder(droppedPlId, null);
                }}
                style={{
                  padding: dragOverUnfolder ? '6px 8px' : '3px 6px',
                  borderRadius: 7,
                  border: dragOverUnfolder
                    ? `1.6px dashed ${theme.bordersAndOutlines}`
                    : `1px solid transparent`,
                  borderBottom: dragOverUnfolder ? undefined : `1.5px solid ${theme.innerBorderColor}`,
                  background: dragOverUnfolder ? accentPlanes.midFace : 'transparent',
                  color: dragOverUnfolder
                    ? ensureContrastText(theme.primaryText, accentPlanes.midFace)
                    : textSecondary,
                  fontSize: 10.2,
                  fontWeight: dragOverUnfolder ? 700 : 600,
                  textAlign: 'center',
                  transition: 'all 120ms ease',
                  flexShrink: 0,
                }}
              >
                {dragOverUnfolder ? '↑ Drop to remove from folder' : 'Loose Playlists'}
              </div>
            ) : (
              <div
                style={{
                  width: '88%',
                  height: 1.5,
                  background: theme.innerBorderColor,
                  margin: '1px auto',
                  flexShrink: 0,
                }}
              />
            )}

            {/* Real User Playlists List (excludes playlists placed inside folders unless filtering!) */}
            {(sidebarFilter === 'all' || sidebarFilter === 'playlists') &&
              (() => {
                const folderedIds = new Set(folders.flatMap((f) => f.playlistIds));
                return [...playlists]
                  .filter((pl) => {
                    const q = sidebarQuery.trim().toLowerCase();
                    if (q) {
                      return (
                        pl.name.toLowerCase().includes(q) ||
                        pl.ownerName.toLowerCase().includes(q)
                      );
                    }
                    return !folderedIds.has(pl.id);
                  })
                  .sort((a, b) => (sidebarSort === 'alpha' ? a.name.localeCompare(b.name) : 0))
                  .map((pl) => {
                    const active = currentRoute.view === 'playlist' && currentRoute.id === pl.id;
                    return (
                      <button
                        key={pl.id}
                        type="button"
                        draggable
                        onDragStart={(e) => {
                          e.dataTransfer.setData('text/cupid-playlist-id', pl.id);
                          e.dataTransfer.effectAllowed = 'move';
                        }}
                        title={`${pl.name} (${pl.trackCount} songs) — Drag onto a folder or right-click`}
                        onContextMenu={(e) => {
                          e.preventDefault();
                          setCtxMenu({ x: e.clientX, y: e.clientY, kind: 'playlist', playlist: pl });
                        }}
                        onClick={() => {
                          setShowLyricsCanvas(false);
                          navigate({ view: 'playlist', id: pl.id });
                        }}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 9,
                        padding: sidebarExpanded ? '4px 6px' : 0,
                        width: sidebarExpanded ? '100%' : 48,
                        height: sidebarExpanded ? 48 : 48,
                        borderRadius: 9,
                        border: `2px solid ${
                          active ? theme.bordersAndOutlines : theme.innerBorderColor
                        }`,
                        background: active ? accentPlanes.topFace : shellPlanes.topFace,
                        color: textPrimary,
                        fontFamily: 'inherit',
                        textAlign: 'left',
                        cursor: 'pointer',
                        overflow: 'hidden',
                        flexShrink: 0,
                      }}
                    >
                      <div
                        style={{
                          width: sidebarExpanded ? 38 : '100%',
                          height: sidebarExpanded ? 38 : '100%',
                          borderRadius: 6,
                          overflow: 'hidden',
                          flexShrink: 0,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          background: shellPlanes.sideShade,
                        }}
                      >
                        {pl.artworkUrl ? (
                          <img
                            src={pl.artworkUrl}
                            alt={pl.name}
                            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                          />
                        ) : (
                          <span style={{ fontSize: 16 }}>♪</span>
                        )}
                      </div>
                      {sidebarExpanded && (
                        <div style={{ minWidth: 0, flex: 1 }}>
                          <div
                            style={{
                              fontSize: 12.5,
                              fontWeight: 700,
                              whiteSpace: 'nowrap',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                            }}
                          >
                            {pl.name}
                          </div>
                          <div
                            style={{
                              fontSize: 10.5,
                              color: textSecondary,
                              whiteSpace: 'nowrap',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                            }}
                          >
                            Playlist • {pl.trackCount > 0 ? `${pl.trackCount} songs` : pl.ownerName}
                          </div>
                        </div>
                      )}
                    </button>
                  );
                });
              })()}

            {/* Saved Albums in Sidebar when Albums filter active */}
            {sidebarExpanded &&
              sidebarFilter === 'albums' &&
              savedAlbums
                .filter((a) => !sidebarQuery.trim() || a.name.toLowerCase().includes(sidebarQuery.toLowerCase()))
                .map((alb) => (
                  <button
                    key={alb.id}
                    type="button"
                    onClick={() => {
                      setShowLyricsCanvas(false);
                      navigate({ view: 'album', id: alb.id });
                    }}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 9,
                      padding: '4px 6px',
                      width: '100%',
                      height: 48,
                      borderRadius: 9,
                      border: `2px solid ${
                        currentRoute.view === 'album' && currentRoute.id === alb.id
                          ? theme.bordersAndOutlines
                          : theme.innerBorderColor
                      }`,
                      background: shellPlanes.topFace,
                      color: textPrimary,
                      fontFamily: 'inherit',
                      textAlign: 'left',
                      cursor: 'pointer',
                      flexShrink: 0,
                    }}
                  >
                    <div
                      style={{
                        width: 38,
                        height: 38,
                        borderRadius: 6,
                        overflow: 'hidden',
                        flexShrink: 0,
                        background: shellPlanes.sideShade,
                      }}
                    >
                      {alb.artworkUrl && (
                        <img src={alb.artworkUrl} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                      )}
                    </div>
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <div style={{ fontSize: 12.5, fontWeight: 700, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {alb.name}
                      </div>
                      <div style={{ fontSize: 10.5, color: textSecondary, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        Album • {alb.artistName}
                      </div>
                    </div>
                  </button>
                ))}

            {/* Followed Artists in Sidebar when Artists filter active */}
            {sidebarExpanded &&
              sidebarFilter === 'artists' &&
              followedArtists
                .filter((a) => !sidebarQuery.trim() || a.name.toLowerCase().includes(sidebarQuery.toLowerCase()))
                .map((ar) => (
                  <button
                    key={ar.id}
                    type="button"
                    onClick={() => {
                      setShowLyricsCanvas(false);
                      navigate({ view: 'artist', id: ar.id });
                    }}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 9,
                      padding: '4px 6px',
                      width: '100%',
                      height: 48,
                      borderRadius: 9,
                      border: `2px solid ${
                        currentRoute.view === 'artist' && currentRoute.id === ar.id
                          ? theme.bordersAndOutlines
                          : theme.innerBorderColor
                      }`,
                      background: shellPlanes.topFace,
                      color: textPrimary,
                      fontFamily: 'inherit',
                      textAlign: 'left',
                      cursor: 'pointer',
                      flexShrink: 0,
                    }}
                  >
                    <div
                      style={{
                        width: 38,
                        height: 38,
                        borderRadius: '50%',
                        overflow: 'hidden',
                        flexShrink: 0,
                        background: shellPlanes.sideShade,
                      }}
                    >
                      {ar.artworkUrl && (
                        <img src={ar.artworkUrl} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                      )}
                    </div>
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <div style={{ fontSize: 12.5, fontWeight: 700, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {ar.name}
                      </div>
                      <div style={{ fontSize: 10.5, color: textSecondary }}>Artist</div>
                    </div>
                  </button>
                ))}
          </div>

          {/* DRAGGABLE SIDEBAR RESIZE HANDLE (Drag left/right to adjust sidebar thickness!) */}
          <div
            data-testid="sidebar-resize-handle"
            title="Drag left or right to resize Your Library sidebar"
            onPointerDown={onSidebarDividerPointerDown}
            onPointerMove={onSidebarDividerPointerMove}
            onPointerUp={onSidebarDividerPointerUp}
            onPointerCancel={onSidebarDividerPointerUp}
            style={{
              width: 7,
              flexShrink: 0,
              cursor: 'col-resize',
              background: isDraggingSidebar ? theme.accentColor.primary : 'transparent',
              borderLeft: `1.8px solid ${theme.innerBorderColor}`,
              position: 'relative',
              zIndex: 8,
              transition: 'background 120ms ease',
            }}
          />

          {/* CENTER BROWSER PANE (OR Expanded In-Window Music Video Theater) */}
          <div
            className="cupid-scroll-pane"
            style={{
              flex: 1,
              minWidth: 0,
              padding: '16px 18px 20px',
              overflowY: 'auto',
              backgroundColor: shellPlanes.topFace,
              ...patternStyle,
            }}
          >
            {showLyricsCanvas ? (
              <LyricsCanvasView
                theme={theme}
                playback={playback}
                positionMs={animState.interpolatedPositionMs}
                lyrics={lyrics}
                loading={lyricsLoading}
                onSeekMs={(ms) => onCommand({ type: 'seek', positionMs: ms })}
                onClose={() => setShowLyricsCanvas(false)}
              />
            ) : videoExpandedTheater && isVideoActive && videoLookup?.match ? (
              <div style={{ width: '100%', height: '100%', minHeight: 380 }}>
                <MusicVideoPlayer
                  theme={theme}
                  match={videoLookup.match}
                  startSec={videoStartSec}
                  spotifyIsPlaying={playback.isPlaying}
                  expanded={true}
                  onToggleExpand={() => setVideoExpandedTheater(false)}
                  onSwitchToArtwork={handleSwitchToArtwork}
                />
              </div>
            ) : !canQuerySpotifyLibrary ? (
              renderConnectGate()
            ) : (
              <>
                {errorMsg && (
                  <div
                    style={{
                      padding: '8px 12px',
                      borderRadius: 9,
                      border: `1.6px solid ${theme.bordersAndOutlines}`,
                      background: shellPlanes.midFace,
                      marginBottom: 12,
                      fontSize: 12.5,
                    }}
                  >
                    {errorMsg}
                  </div>
                )}

                {loading && (
                  <div style={{ fontSize: 12.5, color: textSecondary, marginBottom: 10 }}>
                    Loading from Spotify...
                  </div>
                )}

                {/* VIEW: HOME (Spotify Desktop Layout Styled in Cupid Player's Cute Aesthetic!) */}
                {currentRoute.view === 'home' && homeFeed && (
                  <div>
                    {/* Top Category Pills: All | Music | Playlists | Albums */}
                    <div style={{ display: 'flex', gap: 7, marginBottom: 14, flexWrap: 'wrap' }}>
                      {(
                        [
                          ['all', 'All'],
                          ['music', 'Music'],
                          ['playlists', 'Playlists'],
                          ['albums', 'Albums'],
                        ] as const
                      ).map(([tab, lbl]) => {
                        const active = homeFilter === tab;
                        return (
                          <button
                            key={tab}
                            type="button"
                            onClick={() => setHomeFilter(tab)}
                            style={{
                              padding: '5px 13px',
                              borderRadius: 16,
                              border: `1.6px solid ${theme.bordersAndOutlines}`,
                              background: active ? accentPlanes.midFace : shellPlanes.midFace,
                              color: active
                                ? ensureContrastText(theme.primaryText, accentPlanes.midFace)
                                : textPrimary,
                              fontFamily: 'inherit',
                              fontSize: 12.5,
                              fontWeight: 700,
                              cursor: 'pointer',
                            }}
                          >
                            {lbl}
                          </button>
                        );
                      })}
                    </div>

                    {/* Top 2-Column Quick-Access Shortcuts Grid (Exact Spotify Home Header Grid!) */}
                    <div
                      style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fill, minmax(190px, 1fr))',
                        gap: 8,
                        marginBottom: 20,
                      }}
                    >
                      {/* Shortcut 1: Spotify AI DJ (Exact Top-Left Spot!) */}
                      <button
                        type="button"
                        data-testid="home-spotify-dj-card"
                        onClick={() => void handleLaunchSpotifyDj()}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 10,
                          padding: 0,
                          paddingRight: 10,
                          height: 48,
                          borderRadius: 9,
                          overflow: 'hidden',
                          border: `1.8px solid ${theme.bordersAndOutlines}`,
                          background: shellPlanes.midFace,
                          color: textPrimary,
                          fontFamily: 'inherit',
                          textAlign: 'left',
                          cursor: 'pointer',
                        }}
                      >
                        <div
                          style={{
                            width: 48,
                            height: 48,
                            background:
                              'radial-gradient(circle at 50% 50%, #44E584 0%, #1F9CE4 64%, #1A4D8F 100%)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontSize: 15,
                            fontWeight: 800,
                            color: '#FFFFFF',
                            fontFamily: "'Silkscreen', monospace",
                            flexShrink: 0,
                          }}
                        >
                          DJ
                        </div>
                        <span
                          style={{
                            fontSize: 12.5,
                            fontWeight: 700,
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                          }}
                        >
                          Spotify AI DJ
                        </span>
                      </button>

                      {/* Shortcut 2: Liked Songs */}
                      <button
                        type="button"
                        onClick={() => navigate({ view: 'liked' })}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 10,
                          padding: 0,
                          paddingRight: 10,
                          height: 48,
                          borderRadius: 9,
                          overflow: 'hidden',
                          border: `1.8px solid ${theme.bordersAndOutlines}`,
                          background: shellPlanes.midFace,
                          color: textPrimary,
                          fontFamily: 'inherit',
                          textAlign: 'left',
                          cursor: 'pointer',
                        }}
                      >
                        <div
                          style={{
                            width: 48,
                            height: 48,
                            background: `linear-gradient(135deg, ${theme.accentColor.secondary}, ${theme.accentColor.primary})`,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontSize: 20,
                            color: '#FFFFFF',
                            flexShrink: 0,
                          }}
                        >
                          ♥
                        </div>
                        <span
                          style={{
                            fontSize: 12.5,
                            fontWeight: 700,
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                          }}
                        >
                          Liked Songs
                        </span>
                      </button>

                      {/* Next 7 Top Playlists */}
                      {homeFeed.playlists.slice(0, 7).map((pl) => (
                        <button
                          key={`quick-${pl.id}`}
                          type="button"
                          onClick={() => navigate({ view: 'playlist', id: pl.id })}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 10,
                            padding: 0,
                            paddingRight: 10,
                            height: 48,
                            borderRadius: 9,
                            overflow: 'hidden',
                            border: `1.8px solid ${theme.bordersAndOutlines}`,
                            background: shellPlanes.midFace,
                            color: textPrimary,
                            fontFamily: 'inherit',
                            textAlign: 'left',
                            cursor: 'pointer',
                          }}
                        >
                          <div
                            style={{
                              width: 48,
                              height: 48,
                              background: '#221726',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              flexShrink: 0,
                            }}
                          >
                            {pl.artworkUrl ? (
                              <img
                                src={pl.artworkUrl}
                                alt=""
                                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                              />
                            ) : (
                              <span style={{ fontSize: 18, color: theme.accentColor.primary }}>♪</span>
                            )}
                          </div>
                          <span
                            style={{
                              fontSize: 12.5,
                              fontWeight: 700,
                              whiteSpace: 'nowrap',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                            }}
                          >
                            {pl.name}
                          </span>
                        </button>
                      ))}
                    </div>

                    {/* Shelf 1: Made For <User> / Your Playlists */}
                    {(homeFilter === 'all' || homeFilter === 'playlists') && (
                      <div style={{ marginBottom: 20 }}>
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'baseline',
                            justifyContent: 'space-between',
                            marginBottom: 9,
                          }}
                        >
                          <div>
                            <div style={{ fontSize: 11, color: textSecondary }}>Made For</div>
                            <div style={{ fontSize: 18, fontWeight: 700 }}>
                              {homeFeed.profile ? homeFeed.profile.displayName : 'Your Playlists'} ♥
                            </div>
                          </div>
                        </div>
                        <div
                          style={{
                            display: 'grid',
                            gridTemplateColumns: 'repeat(auto-fill, minmax(134px, 1fr))',
                            gap: 10,
                          }}
                        >
                          {homeFeed.playlists.slice(0, 10).map((pl) => (
                            <button
                              key={pl.id}
                              type="button"
                              onClick={() => navigate({ view: 'playlist', id: pl.id })}
                              style={{
                                padding: 8,
                                borderRadius: 11,
                                border: `1.8px solid ${theme.bordersAndOutlines}`,
                                background: shellPlanes.midFace,
                                color: textPrimary,
                                fontFamily: 'inherit',
                                textAlign: 'left',
                                cursor: 'pointer',
                              }}
                            >
                              <div
                                style={{
                                  width: '100%',
                                  aspectRatio: '1 / 1',
                                  borderRadius: 8,
                                  overflow: 'hidden',
                                  border: `1.4px solid ${theme.bordersAndOutlines}`,
                                  marginBottom: 6,
                                  background: '#221726',
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                }}
                              >
                                {pl.artworkUrl ? (
                                  <img
                                    src={pl.artworkUrl}
                                    alt={pl.name}
                                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                                  />
                                ) : (
                                  <span style={{ fontSize: 24, color: theme.accentColor.primary }}>♪</span>
                                )}
                              </div>
                              <div
                                style={{
                                  fontSize: 12.5,
                                  fontWeight: 700,
                                  whiteSpace: 'nowrap',
                                  overflow: 'hidden',
                                  textOverflow: 'ellipsis',
                                }}
                              >
                                {pl.name}
                              </div>
                              <div style={{ fontSize: 10.5, color: textSecondary }}>
                                {pl.trackCount > 0 ? `${pl.trackCount} songs` : `By ${pl.ownerName}`}
                              </div>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Shelf 1.5: Suggested Spotify Mixes & Personalized Recommendations */}
                    {(homeFilter === 'all' || homeFilter === 'playlists') &&
                      (homeFeed.suggestedPlaylists?.length ?? 0) > 0 && (
                        <div style={{ marginBottom: 20 }}>
                          <div style={{ fontSize: 17, fontWeight: 700, marginBottom: 9 }}>
                            Suggested Mixes & Discovery ✦
                          </div>
                          <div
                            style={{
                              display: 'grid',
                              gridTemplateColumns: 'repeat(auto-fill, minmax(134px, 1fr))',
                              gap: 10,
                            }}
                          >
                            {(homeFeed.suggestedPlaylists ?? []).slice(0, 8).map((pl) => (
                              <button
                                key={`sug-${pl.id}`}
                                type="button"
                                onClick={() => navigate({ view: 'playlist', id: pl.id })}
                                style={{
                                  padding: 8,
                                  borderRadius: 11,
                                  border: `1.8px solid ${theme.bordersAndOutlines}`,
                                  background: shellPlanes.midFace,
                                  color: textPrimary,
                                  fontFamily: 'inherit',
                                  textAlign: 'left',
                                  cursor: 'pointer',
                                }}
                              >
                                <div
                                  style={{
                                    width: '100%',
                                    aspectRatio: '1 / 1',
                                    borderRadius: 8,
                                    overflow: 'hidden',
                                    border: `1.4px solid ${theme.bordersAndOutlines}`,
                                    marginBottom: 6,
                                    background: '#221726',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                  }}
                                >
                                  {pl.artworkUrl ? (
                                    <img
                                      src={pl.artworkUrl}
                                      alt={pl.name}
                                      style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                                    />
                                  ) : (
                                    <span style={{ fontSize: 24, color: theme.accentColor.primary }}>♪</span>
                                  )}
                                </div>
                                <div
                                  style={{
                                    fontSize: 12.5,
                                    fontWeight: 700,
                                    whiteSpace: 'nowrap',
                                    overflow: 'hidden',
                                    textOverflow: 'ellipsis',
                                  }}
                                >
                                  {pl.name}
                                </div>
                                <div style={{ fontSize: 10.5, color: textSecondary }}>
                                  By {pl.ownerName}
                                </div>
                              </button>
                            ))}
                          </div>
                        </div>
                      )}

                    {/* Shelf 2: Jump Back In (REAL Most Recently Played Albums -> Saved Albums!) */}
                    {(homeFilter === 'all' || homeFilter === 'albums') &&
                      ((homeFeed.recentAlbums?.length ?? 0) > 0 || homeFeed.savedAlbums.length > 0) && (
                        <div style={{ marginBottom: 20 }}>
                          <div style={{ fontSize: 17, fontWeight: 700, marginBottom: 9 }}>
                            Jump back in
                          </div>
                          <div
                            style={{
                              display: 'grid',
                              gridTemplateColumns: 'repeat(auto-fill, minmax(134px, 1fr))',
                              gap: 10,
                            }}
                          >
                            {(
                              (homeFeed.recentAlbums?.length ?? 0) > 0
                                ? homeFeed.recentAlbums!
                                : homeFeed.savedAlbums
                            )
                              .slice(0, 8)
                              .map((alb) => (
                                <button
                                  key={alb.id}
                                  type="button"
                                  onClick={() => navigate({ view: 'album', id: alb.id })}
                                  style={{
                                    padding: 8,
                                    borderRadius: 11,
                                    border: `1.8px solid ${theme.bordersAndOutlines}`,
                                    background: shellPlanes.midFace,
                                    color: textPrimary,
                                    fontFamily: 'inherit',
                                    textAlign: 'left',
                                    cursor: 'pointer',
                                  }}
                                >
                                  <div
                                    style={{
                                      width: '100%',
                                      aspectRatio: '1 / 1',
                                      borderRadius: 8,
                                      overflow: 'hidden',
                                      border: `1.4px solid ${theme.bordersAndOutlines}`,
                                      marginBottom: 6,
                                      background: '#221726',
                                    }}
                                  >
                                    {alb.artworkUrl && (
                                      <img
                                        src={alb.artworkUrl}
                                        alt={alb.name}
                                        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                                      />
                                    )}
                                  </div>
                                  <div
                                    style={{
                                      fontSize: 12.5,
                                      fontWeight: 700,
                                      whiteSpace: 'nowrap',
                                      overflow: 'hidden',
                                      textOverflow: 'ellipsis',
                                    }}
                                  >
                                    {alb.name}
                                  </div>
                                  <div
                                    style={{
                                      fontSize: 10.5,
                                      color: textSecondary,
                                      whiteSpace: 'nowrap',
                                      overflow: 'hidden',
                                      textOverflow: 'ellipsis',
                                    }}
                                  >
                                    {alb.artistName}
                                  </div>
                                </button>
                              ))}
                          </div>
                        </div>
                      )}

                    {/* Shelf 3: Your Top & Recent Artists */}
                    {(homeFilter === 'all' || homeFilter === 'music') &&
                      (homeFeed.topArtists?.length ?? 0) > 0 && (
                        <div style={{ marginBottom: 20 }}>
                          <div style={{ fontSize: 17, fontWeight: 700, marginBottom: 9 }}>
                            Your Top & Recent Artists ★
                          </div>
                          <div
                            style={{
                              display: 'grid',
                              gridTemplateColumns: 'repeat(auto-fill, minmax(118px, 1fr))',
                              gap: 10,
                            }}
                          >
                            {(homeFeed.topArtists ?? []).slice(0, 8).map((ar) => (
                              <button
                                key={`home-ar-${ar.id}`}
                                type="button"
                                onClick={() => navigate({ view: 'artist', id: ar.id })}
                                style={{
                                  padding: 9,
                                  borderRadius: 11,
                                  border: `1.8px solid ${theme.bordersAndOutlines}`,
                                  background: shellPlanes.midFace,
                                  color: textPrimary,
                                  fontFamily: 'inherit',
                                  textAlign: 'center',
                                  cursor: 'pointer',
                                }}
                              >
                                <div
                                  style={{
                                    width: 72,
                                    height: 72,
                                    borderRadius: '50%',
                                    margin: '0 auto 7px',
                                    overflow: 'hidden',
                                    border: `1.6px solid ${theme.bordersAndOutlines}`,
                                    background: '#221726',
                                  }}
                                >
                                  {ar.artworkUrl && (
                                    <img
                                      src={ar.artworkUrl}
                                      alt={ar.name}
                                      style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                                    />
                                  )}
                                </div>
                                <div
                                  style={{
                                    fontSize: 12,
                                    fontWeight: 700,
                                    whiteSpace: 'nowrap',
                                    overflow: 'hidden',
                                    textOverflow: 'ellipsis',
                                  }}
                                >
                                  {ar.name}
                                </div>
                                <div style={{ fontSize: 10, color: textSecondary }}>Artist</div>
                              </button>
                            ))}
                          </div>
                        </div>
                      )}

                    {/* Recently Played Tracks */}
                    {(homeFilter === 'all' || homeFilter === 'music') &&
                      homeFeed.recentlyPlayed.length > 0 && (
                        <>
                          <div style={{ fontSize: 16, fontWeight: 700, marginBottom: 4 }}>
                            Recents
                          </div>
                          {renderTrackTable(homeFeed.recentlyPlayed.slice(0, 12))}
                        </>
                      )}
                  </div>
                )}

                {/* VIEW: SEARCH */}
                {currentRoute.view === 'search' && (
                  <div>
                    <div style={{ display: 'flex', gap: 6, marginBottom: 12, flexWrap: 'wrap' }}>
                      {(['all', 'tracks', 'artists', 'albums', 'playlists'] as const).map((tab) => (
                        <button
                          key={tab}
                          type="button"
                          onClick={() => setSearchTab(tab)}
                          style={{
                            padding: '4px 10px',
                            borderRadius: 14,
                            border: `1.6px solid ${theme.bordersAndOutlines}`,
                            background: searchTab === tab ? accentPlanes.midFace : btnPlanes.topFace,
                            color: textPrimary,
                            fontFamily: 'inherit',
                            fontSize: 12,
                            fontWeight: 600,
                            textTransform: 'capitalize',
                            cursor: 'pointer',
                          }}
                        >
                          {tab}
                        </button>
                      ))}
                    </div>

                    {!searchResults ? (
                      <div style={{ padding: '24px 10px', color: textSecondary, fontSize: 13 }}>
                        Type in the search bar above to search songs, artists, albums, and playlists across Spotify.
                      </div>
                    ) : (
                      <>
                        {(searchTab === 'all' || searchTab === 'tracks') &&
                          searchResults.tracks.length > 0 && (
                            <div style={{ marginBottom: 16 }}>
                              <div style={{ fontSize: 14, fontWeight: 700 }}>Songs</div>
                              {renderTrackTable(searchResults.tracks)}
                            </div>
                          )}

                        {(searchTab === 'all' || searchTab === 'artists') &&
                          searchResults.artists.length > 0 && (
                            <div style={{ marginBottom: 16 }}>
                              <div style={{ fontSize: 14, fontWeight: 700, marginBottom: 8 }}>
                                Artists
                              </div>
                              <div
                                style={{
                                  display: 'grid',
                                  gridTemplateColumns: 'repeat(auto-fill, minmax(112px, 1fr))',
                                  gap: 10,
                                }}
                              >
                                {searchResults.artists.map((ar) => (
                                  <button
                                    key={ar.id}
                                    type="button"
                                    onClick={() => navigate({ view: 'artist', id: ar.id })}
                                    style={{
                                      padding: 8,
                                      borderRadius: 10,
                                      border: `1.6px solid ${theme.bordersAndOutlines}`,
                                      background: shellPlanes.midFace,
                                      color: textPrimary,
                                      fontFamily: 'inherit',
                                      textAlign: 'center',
                                      cursor: 'pointer',
                                    }}
                                  >
                                    <div
                                      style={{
                                        width: 64,
                                        height: 64,
                                        borderRadius: '50%',
                                        margin: '0 auto 6px',
                                        overflow: 'hidden',
                                        border: `1.6px solid ${theme.bordersAndOutlines}`,
                                        background: '#221726',
                                      }}
                                    >
                                      {ar.artworkUrl && (
                                        <img
                                          src={ar.artworkUrl}
                                          alt={ar.name}
                                          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                                        />
                                      )}
                                    </div>
                                    <div
                                      style={{
                                        fontSize: 12,
                                        fontWeight: 700,
                                        whiteSpace: 'nowrap',
                                        overflow: 'hidden',
                                        textOverflow: 'ellipsis',
                                      }}
                                    >
                                      {ar.name}
                                    </div>
                                  </button>
                                ))}
                              </div>
                            </div>
                          )}

                        {(searchTab === 'all' || searchTab === 'albums') &&
                          searchResults.albums.length > 0 && (
                            <div style={{ marginBottom: 16 }}>
                              <div style={{ fontSize: 14, fontWeight: 700, marginBottom: 8 }}>
                                Albums
                              </div>
                              <div
                                style={{
                                  display: 'grid',
                                  gridTemplateColumns: 'repeat(auto-fill, minmax(120px, 1fr))',
                                  gap: 10,
                                }}
                              >
                                {searchResults.albums.map((alb) => (
                                  <button
                                    key={alb.id}
                                    type="button"
                                    onClick={() => navigate({ view: 'album', id: alb.id })}
                                    style={{
                                      padding: 8,
                                      borderRadius: 10,
                                      border: `1.6px solid ${theme.bordersAndOutlines}`,
                                      background: shellPlanes.midFace,
                                      color: textPrimary,
                                      fontFamily: 'inherit',
                                      textAlign: 'left',
                                      cursor: 'pointer',
                                    }}
                                  >
                                    {alb.artworkUrl && (
                                      <img
                                        src={alb.artworkUrl}
                                        alt={alb.name}
                                        style={{
                                          width: '100%',
                                          aspectRatio: '1 / 1',
                                          borderRadius: 7,
                                          objectFit: 'cover',
                                          border: `1.3px solid ${theme.bordersAndOutlines}`,
                                          marginBottom: 5,
                                        }}
                                      />
                                    )}
                                    <div
                                      style={{
                                        fontSize: 12,
                                        fontWeight: 700,
                                        whiteSpace: 'nowrap',
                                        overflow: 'hidden',
                                        textOverflow: 'ellipsis',
                                      }}
                                    >
                                      {alb.name}
                                    </div>
                                    <div style={{ fontSize: 10.5, color: textSecondary }}>
                                      {alb.artistName}
                                    </div>
                                  </button>
                                ))}
                              </div>
                            </div>
                          )}

                        {(searchTab === 'all' || searchTab === 'playlists') &&
                          searchResults.playlists.length > 0 && (
                            <div>
                              <div style={{ fontSize: 14, fontWeight: 700, marginBottom: 8 }}>
                                Playlists
                              </div>
                              <div
                                style={{
                                  display: 'grid',
                                  gridTemplateColumns: 'repeat(auto-fill, minmax(120px, 1fr))',
                                  gap: 10,
                                }}
                              >
                                {searchResults.playlists.map((pl) => (
                                  <button
                                    key={pl.id}
                                    type="button"
                                    onClick={() => navigate({ view: 'playlist', id: pl.id })}
                                    style={{
                                      padding: 8,
                                      borderRadius: 10,
                                      border: `1.6px solid ${theme.bordersAndOutlines}`,
                                      background: shellPlanes.midFace,
                                      color: textPrimary,
                                      fontFamily: 'inherit',
                                      textAlign: 'left',
                                      cursor: 'pointer',
                                    }}
                                  >
                                    {pl.artworkUrl && (
                                      <img
                                        src={pl.artworkUrl}
                                        alt={pl.name}
                                        style={{
                                          width: '100%',
                                          aspectRatio: '1 / 1',
                                          borderRadius: 7,
                                          objectFit: 'cover',
                                          border: `1.3px solid ${theme.bordersAndOutlines}`,
                                          marginBottom: 5,
                                        }}
                                      />
                                    )}
                                    <div
                                      style={{
                                        fontSize: 12,
                                        fontWeight: 700,
                                        whiteSpace: 'nowrap',
                                        overflow: 'hidden',
                                        textOverflow: 'ellipsis',
                                      }}
                                    >
                                      {pl.name}
                                    </div>
                                  </button>
                                ))}
                              </div>
                            </div>
                          )}
                      </>
                    )}
                  </div>
                )}

                {/* VIEW: PLAYLIST DETAIL (Faithful to Reference Screenshot Header & Action Bar!) */}
                {currentRoute.view === 'playlist' && activePlaylist && (
                  <div>
                    <div style={{ display: 'flex', gap: 16, alignItems: 'flex-end', marginBottom: 14 }}>
                      <div
                        style={{
                          width: 112,
                          height: 112,
                          borderRadius: 12,
                          overflow: 'hidden',
                          border: `2px solid ${theme.bordersAndOutlines}`,
                          background: shellPlanes.midFace,
                          flexShrink: 0,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        {activePlaylist.artworkUrl ? (
                          <img
                            src={activePlaylist.artworkUrl}
                            alt={activePlaylist.name}
                            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                          />
                        ) : (
                          <span style={{ fontSize: 34, color: theme.accentColor.primary }}>♪</span>
                        )}
                      </div>
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontSize: 11.5, color: textSecondary }}>
                          {activePlaylist.isPublic ? 'Public Playlist' : 'Private Playlist'}
                        </div>
                        <div style={{ fontSize: 24, fontWeight: 700, lineHeight: 1.15, margin: '4px 0' }}>
                          {activePlaylist.name}
                        </div>
                        {activePlaylist.description && (
                          <div style={{ fontSize: 12, color: textSecondary, marginBottom: 4 }}>
                            {activePlaylist.description}
                          </div>
                        )}
                        <div style={{ fontSize: 12, color: textSecondary }}>
                          <strong>{activePlaylist.ownerName}</strong> •{' '}
                          {activePlaylist.trackCount || activePlaylist.tracks.length} songs
                          {activePlaylist.totalDurationMs > 0
                            ? ` • ${formatPlaylistDuration(activePlaylist.totalDurationMs)}`
                            : ''}
                        </div>
                      </div>
                    </div>

                    {/* Action Bar: Circular Play, Shuffle, Edit Details, Filter */}
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 10,
                        marginBottom: 8,
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <button
                          type="button"
                          title="Play Playlist"
                          onClick={() => {
                            void handlePlayPayload({ contextUri: activePlaylist.uri });
                            if (activePlaylist.isRestrictedByApi) {
                              setTimeout(() => setRefreshNonce((n) => n + 1), 700);
                            }
                          }}
                          style={{
                            width: 44,
                            height: 44,
                            borderRadius: '50%',
                            background: accentPlanes.midFace,
                            color: ensureContrastText(theme.primaryText, accentPlanes.midFace),
                            border: `2px solid ${theme.bordersAndOutlines}`,
                            boxShadow: `inset 0 1.5px 0 ${accentPlanes.specular}, 0 2px 0 ${accentPlanes.sideShade}`,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            padding: 0,
                            cursor: 'pointer',
                          }}
                        >
                          <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
                            <polygon
                              points="4.6,2.2 13.8,8 4.6,13.8"
                              fill="currentColor"
                              stroke="currentColor"
                              strokeWidth="1"
                              strokeLinejoin="round"
                            />
                          </svg>
                        </button>
                        <button
                          type="button"
                          title="Shuffle Play"
                          onClick={() => {
                            onCommand({ type: 'setShuffle', shuffle: true });
                            void handlePlayPayload({ contextUri: activePlaylist.uri });
                            if (activePlaylist.isRestrictedByApi) {
                              setTimeout(() => setRefreshNonce((n) => n + 1), 700);
                            }
                          }}
                          style={{
                            padding: '6px 10px',
                            borderRadius: 8,
                            border: `1.6px solid ${theme.bordersAndOutlines}`,
                            background: btnPlanes.topFace,
                            color: textPrimary,
                            fontFamily: 'inherit',
                            fontSize: 12,
                            cursor: 'pointer',
                          }}
                        >
                          ⇄ Shuffle
                        </button>
                        {homeFeed?.profile?.id === activePlaylist.ownerId && (
                          <button
                            type="button"
                            onClick={() =>
                              setPlaylistModal({
                                mode: 'edit',
                                playlistId: activePlaylist.id,
                                name: activePlaylist.name,
                                description: activePlaylist.description,
                              })
                            }
                            style={{
                              padding: '6px 10px',
                              borderRadius: 8,
                              border: `1.6px solid ${theme.bordersAndOutlines}`,
                              background: btnPlanes.topFace,
                              color: textPrimary,
                              fontFamily: 'inherit',
                              fontSize: 12,
                              cursor: 'pointer',
                            }}
                          >
                            ✎ Edit
                          </button>
                        )}
                      </div>

                      <input
                        type="text"
                        placeholder="Filter playlist..."
                        value={playlistFilter}
                        onChange={(e) => setPlaylistFilter(e.target.value)}
                        style={{
                          width: 140,
                          padding: '4px 8px',
                          borderRadius: 8,
                          border: `1.5px solid ${theme.bordersAndOutlines}`,
                          background: shellPlanes.specular,
                          color: textPrimary,
                          fontFamily: 'inherit',
                          fontSize: 12,
                        }}
                      />
                    </div>

                    {activePlaylist.isRestrictedByApi && activePlaylist.tracks.length === 0 ? (
                      (() => {
                        const rawQueueTracks = [
                          ...(queueState.currentlyPlaying ? [queueState.currentlyPlaying] : []),
                          ...queueState.queue,
                        ];
                        const f = playlistFilter.trim().toLowerCase();
                        const filteredQueue = f
                          ? rawQueueTracks.filter(
                              (t) =>
                                t.name.toLowerCase().includes(f) ||
                                t.artists.some((a) => a.name.toLowerCase().includes(f))
                            )
                          : rawQueueTracks;
                        return (
                          <SpotifyPlaylistEmbed
                            playlistId={activePlaylist.id}
                            playlistName={activePlaylist.name}
                            theme={theme}
                            isNight={isNight}
                            embedEnabled={config.library.enableSpotifyEmbedFallback}
                            viewTab={restrictedViewTab}
                            queueTracks={filteredQueue}
                            onChangeTab={setRestrictedViewTab}
                            onPlayPlaylist={() => {
                              void handlePlayPayload({ contextUri: activePlaylist.uri });
                              setTimeout(() => setRefreshNonce((n) => n + 1), 700);
                            }}
                            renderQueueTrackTable={(tracks) => renderTrackTable(tracks)}
                          />
                        );
                      })()
                    ) : (
                      renderTrackTable(
                        activePlaylist.tracks.filter((t) => {
                          const f = playlistFilter.trim().toLowerCase();
                          if (!f) return true;
                          return (
                            t.name.toLowerCase().includes(f) ||
                            t.artists.some((a) => a.name.toLowerCase().includes(f))
                          );
                        }),
                        activePlaylist.uri,
                        homeFeed?.profile?.id === activePlaylist.ownerId
                          ? activePlaylist.id
                          : undefined
                      )
                    )}
                  </div>
                )}

                {/* VIEW: LIKED SONGS */}
                {currentRoute.view === 'liked' && (
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 12 }}>
                      <div
                        style={{
                          width: 90,
                          height: 90,
                          borderRadius: 12,
                          background: accentPlanes.midFace,
                          border: `2px solid ${theme.bordersAndOutlines}`,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontSize: 38,
                        }}
                      >
                        ♥
                      </div>
                      <div>
                        <div style={{ fontSize: 11.5, color: textSecondary }}>Collection</div>
                        <div style={{ fontSize: 24, fontWeight: 700 }}>Liked Songs</div>
                        <div style={{ fontSize: 12, color: textSecondary }}>
                          {likedSongs.length} saved tracks
                        </div>
                      </div>
                    </div>
                    {renderTrackTable(likedSongs)}
                  </div>
                )}

                {/* VIEW: SAVED ALBUMS */}
                {currentRoute.view === 'albums' && (
                  <div>
                    <div style={{ fontSize: 20, fontWeight: 700, marginBottom: 12 }}>
                      Saved Albums
                    </div>
                    <div
                      style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fill, minmax(130px, 1fr))',
                        gap: 10,
                      }}
                    >
                      {savedAlbums.map((alb) => (
                        <button
                          key={alb.id}
                          type="button"
                          onClick={() => navigate({ view: 'album', id: alb.id })}
                          style={{
                            padding: 8,
                            borderRadius: 11,
                            border: `1.8px solid ${theme.bordersAndOutlines}`,
                            background: shellPlanes.midFace,
                            color: textPrimary,
                            fontFamily: 'inherit',
                            textAlign: 'left',
                            cursor: 'pointer',
                          }}
                        >
                          {alb.artworkUrl && (
                            <img
                              src={alb.artworkUrl}
                              alt={alb.name}
                              style={{
                                width: '100%',
                                aspectRatio: '1 / 1',
                                borderRadius: 8,
                                objectFit: 'cover',
                                border: `1.4px solid ${theme.bordersAndOutlines}`,
                                marginBottom: 6,
                              }}
                            />
                          )}
                          <div
                            style={{
                              fontSize: 12.5,
                              fontWeight: 700,
                              whiteSpace: 'nowrap',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                            }}
                          >
                            {alb.name}
                          </div>
                          <div style={{ fontSize: 11, color: textSecondary }}>{alb.artistName}</div>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* VIEW: ALBUM DETAIL */}
                {currentRoute.view === 'album' && activeAlbum && (
                  <div>
                    <div style={{ display: 'flex', gap: 14, alignItems: 'flex-end', marginBottom: 12 }}>
                      {activeAlbum.artworkUrl && (
                        <img
                          src={activeAlbum.artworkUrl}
                          alt={activeAlbum.name}
                          style={{
                            width: 108,
                            height: 108,
                            borderRadius: 12,
                            border: `2px solid ${theme.bordersAndOutlines}`,
                            objectFit: 'cover',
                          }}
                        />
                      )}
                      <div>
                        <div style={{ fontSize: 11.5, color: textSecondary }}>Album</div>
                        <div style={{ fontSize: 22, fontWeight: 700 }}>{activeAlbum.name}</div>
                        <div style={{ fontSize: 12.5, color: textSecondary }}>
                          {activeAlbum.artistName} • {activeAlbum.releaseDate.slice(0, 4)} •{' '}
                          {activeAlbum.totalTracks} tracks
                        </div>
                        <button
                          type="button"
                          onClick={() => void handlePlayPayload({ contextUri: activeAlbum.uri })}
                          style={{
                            marginTop: 8,
                            padding: '5px 14px',
                            borderRadius: 16,
                            border: `1.8px solid ${theme.bordersAndOutlines}`,
                            background: accentPlanes.midFace,
                            color: ensureContrastText(theme.primaryText, accentPlanes.midFace),
                            fontFamily: 'inherit',
                            fontSize: 12.5,
                            fontWeight: 700,
                            cursor: 'pointer',
                          }}
                        >
                          ▶ Play Album
                        </button>
                      </div>
                    </div>
                    {renderTrackTable(activeAlbum.tracks, activeAlbum.uri)}
                  </div>
                )}

                {/* VIEW: FOLLOWED ARTISTS */}
                {currentRoute.view === 'artists' && (
                  <div>
                    <div style={{ fontSize: 20, fontWeight: 700, marginBottom: 12 }}>
                      Followed Artists
                    </div>
                    <div
                      style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fill, minmax(122px, 1fr))',
                        gap: 10,
                      }}
                    >
                      {followedArtists.map((ar) => (
                        <button
                          key={ar.id}
                          type="button"
                          onClick={() => navigate({ view: 'artist', id: ar.id })}
                          style={{
                            padding: 10,
                            borderRadius: 11,
                            border: `1.8px solid ${theme.bordersAndOutlines}`,
                            background: shellPlanes.midFace,
                            color: textPrimary,
                            fontFamily: 'inherit',
                            textAlign: 'center',
                            cursor: 'pointer',
                          }}
                        >
                          <div
                            style={{
                              width: 72,
                              height: 72,
                              borderRadius: '50%',
                              margin: '0 auto 6px',
                              overflow: 'hidden',
                              border: `1.6px solid ${theme.bordersAndOutlines}`,
                              background: '#221726',
                            }}
                          >
                            {ar.artworkUrl && (
                              <img
                                src={ar.artworkUrl}
                                alt={ar.name}
                                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                              />
                            )}
                          </div>
                          <div style={{ fontSize: 12.5, fontWeight: 700 }}>{ar.name}</div>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* VIEW: ARTIST DETAIL */}
                {currentRoute.view === 'artist' && activeArtist && (
                  <div>
                    <div style={{ display: 'flex', gap: 14, alignItems: 'center', marginBottom: 14 }}>
                      {activeArtist.artworkUrl && (
                        <img
                          src={activeArtist.artworkUrl}
                          alt={activeArtist.name}
                          style={{
                            width: 96,
                            height: 96,
                            borderRadius: '50%',
                            objectFit: 'cover',
                            border: `2px solid ${theme.bordersAndOutlines}`,
                          }}
                        />
                      )}
                      <div>
                        <div style={{ fontSize: 11.5, color: textSecondary }}>Artist</div>
                        <div style={{ fontSize: 24, fontWeight: 700 }}>{activeArtist.name}</div>
                        <div style={{ fontSize: 12, color: textSecondary }}>
                          {activeArtist.followers.toLocaleString()} followers
                        </div>
                        <button
                          type="button"
                          onClick={() => void handlePlayPayload({ contextUri: activeArtist.uri })}
                          style={{
                            marginTop: 7,
                            padding: '5px 14px',
                            borderRadius: 16,
                            border: `1.8px solid ${theme.bordersAndOutlines}`,
                            background: accentPlanes.midFace,
                            color: ensureContrastText(theme.primaryText, accentPlanes.midFace),
                            fontFamily: 'inherit',
                            fontSize: 12.5,
                            fontWeight: 700,
                            cursor: 'pointer',
                          }}
                        >
                          ▶ Play Popular
                        </button>
                      </div>
                    </div>
                    <div style={{ fontSize: 14, fontWeight: 700 }}>Popular Tracks</div>
                    {renderTrackTable(activeArtist.topTracks)}
                  </div>
                )}
              </>
            )}
          </div>

          {/* RIGHT PANEL: Now Playing Artwork/Video + Live Lyrics Preview + Queue + Artist Info */}
          {showRightPanel && !videoExpandedTheater && (
            <NowPlayingSidePanel
              theme={theme}
              playback={playback}
              positionMs={animState.interpolatedPositionMs}
              librarySettings={config.library}
              artistDetail={nowPlayingArtist}
              queueState={queueState}
              lyrics={lyrics}
              lyricsLoading={lyricsLoading}
              videoLookup={videoLookup}
              isVideoActive={isVideoActive}
              videoStartSec={videoStartSec}
              isCurrentTrackLiked={likedIds.has(playback.trackId)}
              onActivateVideo={handleActivateVideo}
              onSwitchToArtwork={handleSwitchToArtwork}
              onExpandVideoTheater={() => setVideoExpandedTheater(true)}
              onOpenFullLyrics={() => setShowLyricsCanvas(true)}
              onToggleLikeCurrent={() => playback.trackId && void handleToggleLike(playback.trackId)}
              onPlayQueueTrack={(t) => void handlePlayPayload({ uris: [t.uri] })}
              onOpenSearch={() => {
                setShowLyricsCanvas(false);
                navigate({ view: 'search' });
              }}
              onOpenArtist={(id) => {
                setShowLyricsCanvas(false);
                navigate({ view: 'artist', id });
              }}
            />
          )}
        </div>

        {/* ============================================================
            3. BOTTOM PLAYBACK BAR
           ============================================================ */}
        <LibraryPlaybackBar
          theme={theme}
          playback={playback}
          interpolatedPositionMs={animState.interpolatedPositionMs}
          isCurrentTrackLiked={likedIds.has(playback.trackId)}
          hasMusicVideo={Boolean(videoLookup?.available && videoLookup.match)}
          isVideoActive={isVideoActive}
          isLyricsActive={showLyricsCanvas}
          hasLyrics={Boolean(lyrics?.available && !lyrics.instrumental)}
          showRightPanel={showRightPanel}
          onCommand={onCommand}
          onToggleLikeCurrent={() => playback.trackId && void handleToggleLike(playback.trackId)}
          onToggleLyrics={() => setShowLyricsCanvas((v) => !v)}
          onToggleRightPanel={() => setShowRightPanel((v) => !v)}
          onToggleVideo={() => {
            if (isVideoActive) handleSwitchToArtwork(0);
            else handleActivateVideo();
          }}
          onOpenSpotifySettings={() => void getBridge().openSettingsWindow('spotify')}
        />

        {/* Free Corner Resize Grip */}
        <div
          title="Drag to resize library"
          onPointerDown={onResizePointerDown}
          onPointerMove={onResizePointerMove}
          onPointerUp={onResizePointerUp}
          onPointerCancel={onResizePointerUp}
          style={{
            position: 'absolute',
            right: 2,
            bottom: 2,
            width: 18,
            height: 18,
            cursor: 'nwse-resize',
            zIndex: 25,
          }}
        />
      </div>

      {/* Create / Edit Playlist Modal */}
      {playlistModal && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.42)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 60,
          }}
        >
          <div
            style={{
              width: 340,
              background: theme.widgetBackground.primary,
              border: `2.4px solid ${theme.bordersAndOutlines}`,
              borderRadius: 14,
              padding: 16,
              boxShadow: '0 10px 28px rgba(0,0,0,0.38)',
            }}
          >
            <div style={{ fontSize: 16, fontWeight: 700, marginBottom: 10 }}>
              {playlistModal.mode === 'create' ? 'Create New Playlist' : 'Edit Playlist Details'}
            </div>
            <label style={{ display: 'block', fontSize: 12, marginBottom: 4 }}>Name</label>
            <input
              type="text"
              value={playlistModal.name}
              onChange={(e) => setPlaylistModal({ ...playlistModal, name: e.target.value })}
              style={{
                width: '100%',
                boxSizing: 'border-box',
                padding: '6px 8px',
                borderRadius: 7,
                border: `1.8px solid ${theme.bordersAndOutlines}`,
                background: shellPlanes.specular,
                color: textPrimary,
                fontFamily: 'inherit',
                marginBottom: 10,
              }}
            />
            <label style={{ display: 'block', fontSize: 12, marginBottom: 4 }}>Description</label>
            <input
              type="text"
              value={playlistModal.description}
              onChange={(e) => setPlaylistModal({ ...playlistModal, description: e.target.value })}
              style={{
                width: '100%',
                boxSizing: 'border-box',
                padding: '6px 8px',
                borderRadius: 7,
                border: `1.8px solid ${theme.bordersAndOutlines}`,
                background: shellPlanes.specular,
                color: textPrimary,
                fontFamily: 'inherit',
                marginBottom: 14,
              }}
            />
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button
                type="button"
                onClick={() => setPlaylistModal(null)}
                style={{
                  padding: '6px 12px',
                  borderRadius: 8,
                  border: `1.6px solid ${theme.bordersAndOutlines}`,
                  background: btnPlanes.topFace,
                  color: textPrimary,
                  fontFamily: 'inherit',
                  cursor: 'pointer',
                }}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void handleSavePlaylistModal()}
                style={{
                  padding: '6px 14px',
                  borderRadius: 8,
                  border: `1.8px solid ${theme.bordersAndOutlines}`,
                  background: accentPlanes.midFace,
                  color: ensureContrastText(theme.primaryText, accentPlanes.midFace),
                  fontFamily: 'inherit',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                Save
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 1-Click Smart Folder Setup Wizard Modal */}
      {smartFolderPreview && (
        <div
          data-testid="smart-folder-wizard-modal"
          onClick={() => setSmartFolderPreview(null)}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.46)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 65,
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: 440,
              maxHeight: '82vh',
              display: 'flex',
              flexDirection: 'column',
              background: theme.widgetBackground.primary,
              border: `2.4px solid ${theme.bordersAndOutlines}`,
              borderRadius: 14,
              padding: 16,
              boxShadow: '0 10px 28px rgba(0,0,0,0.38)',
            }}
          >
            <div style={{ fontSize: 16, fontWeight: 700, marginBottom: 4 }}>
              ✨ Smart Folder Setup Wizard
            </div>
            <div style={{ fontSize: 11.5, color: textSecondary, marginBottom: 10, lineHeight: 1.4 }}>
              We grouped your {playlists.length} Spotify playlists by mood & theme. Rename any
              folder or uncheck ones you want to keep loose, then click Save!
            </div>

            <div
              className="cupid-scroll-pane"
              style={{
                flex: 1,
                minHeight: 160,
                maxHeight: 300,
                overflowY: 'auto',
                display: 'flex',
                flexDirection: 'column',
                gap: 7,
                padding: 6,
                borderRadius: 10,
                border: `1.5px solid ${theme.innerBorderColor}`,
                background: shellPlanes.midFace,
                marginBottom: 12,
              }}
            >
              {smartFolderPreview.map((item, idx) => {
                const sampleNames = item.playlistIds
                  .slice(0, 3)
                  .map((id) => playlists.find((p) => p.id === id)?.name)
                  .filter(Boolean)
                  .join(', ');
                return (
                  <div
                    key={item.id}
                    style={{
                      padding: '8px 9px',
                      borderRadius: 9,
                      border: `1.5px solid ${
                        item.enabled ? theme.bordersAndOutlines : theme.innerBorderColor
                      }`,
                      background: item.enabled ? shellPlanes.topFace : 'transparent',
                      opacity: item.enabled ? 1 : 0.62,
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <input
                        type="checkbox"
                        checked={item.enabled}
                        onChange={(e) => {
                          const checked = e.target.checked;
                          setSmartFolderPreview((prev) =>
                            prev
                              ? prev.map((f, i) => (i === idx ? { ...f, enabled: checked } : f))
                              : prev
                          );
                        }}
                      />
                      <ThemedFolderIcon theme={theme} size={17} />
                      <input
                        type="text"
                        value={item.name}
                        onChange={(e) => {
                          const val = e.target.value;
                          setSmartFolderPreview((prev) =>
                            prev ? prev.map((f, i) => (i === idx ? { ...f, name: val } : f)) : prev
                          );
                        }}
                        style={{
                          flex: 1,
                          padding: '3px 7px',
                          borderRadius: 6,
                          border: `1.4px solid ${theme.innerBorderColor}`,
                          background: shellPlanes.specular,
                          color: textPrimary,
                          fontFamily: 'inherit',
                          fontSize: 12.5,
                          fontWeight: 700,
                        }}
                      />
                      <span style={{ fontSize: 11, color: textSecondary, whiteSpace: 'nowrap' }}>
                        {item.playlistIds.length} playlists
                      </span>
                    </div>
                    {sampleNames && (
                      <div
                        style={{
                          fontSize: 10.5,
                          color: textSecondary,
                          marginTop: 4,
                          marginLeft: 26,
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                        }}
                      >
                        e.g. {sampleNames}
                        {item.playlistIds.length > 3 ? ` +${item.playlistIds.length - 3} more` : ''}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button
                type="button"
                onClick={() => setSmartFolderPreview(null)}
                style={{
                  padding: '6px 12px',
                  borderRadius: 8,
                  border: `1.6px solid ${theme.bordersAndOutlines}`,
                  background: btnPlanes.topFace,
                  color: textPrimary,
                  fontFamily: 'inherit',
                  cursor: 'pointer',
                }}
              >
                Cancel
              </button>
              <button
                type="button"
                data-testid="save-smart-folders-btn"
                onClick={() => {
                  const chosenFolders: PlaylistFolder[] = smartFolderPreview
                    .filter((f) => f.enabled && f.name.trim() && f.playlistIds.length > 0)
                    .map((f) => ({
                      id: f.id,
                      name: f.name.trim(),
                      playlistIds: f.playlistIds,
                      collapsed: true,
                    }));
                  updateFolders(() => chosenFolders);
                  setSmartFolderPreview(null);
                  showToast(`Created ${chosenFolders.length} smart playlist folders ♥✨`);
                }}
                style={{
                  padding: '6px 14px',
                  borderRadius: 8,
                  border: `1.8px solid ${theme.bordersAndOutlines}`,
                  background: accentPlanes.midFace,
                  color: ensureContrastText(theme.primaryText, accentPlanes.midFace),
                  fontFamily: 'inherit',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                Save Folders ({smartFolderPreview.filter((f) => f.enabled).length})
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Bulk Create / Edit Playlist Folder Organizer Modal */}
      {folderModal && (
        <div
          onClick={() => setFolderModal(null)}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.44)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 60,
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: 410,
              maxHeight: '80vh',
              display: 'flex',
              flexDirection: 'column',
              background: theme.widgetBackground.primary,
              border: `2.4px solid ${theme.bordersAndOutlines}`,
              borderRadius: 14,
              padding: 16,
              boxShadow: '0 10px 28px rgba(0,0,0,0.38)',
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 7,
                fontSize: 16,
                fontWeight: 700,
                marginBottom: 4,
              }}
            >
              <ThemedFolderIcon theme={theme} size={19} open />
              <span>
                {folderModal.id ? 'Edit Folder & Playlists' : 'Create & Fill Playlist Folder'}
              </span>
            </div>
            <div style={{ fontSize: 11.2, color: textSecondary, marginBottom: 10, lineHeight: 1.4 }}>
              Spotify's official Web API doesn't expose desktop folders to third-party apps—check
              off playlists below (or drag & drop playlists onto folders in the sidebar) to mirror
              your folders permanently!
            </div>

            <input
              type="text"
              autoFocus
              placeholder="Folder name (e.g. Sleepish, Sad, Hype/Dance)..."
              value={folderModal.name}
              onChange={(e) => setFolderModal({ ...folderModal, name: e.target.value })}
              style={{
                width: '100%',
                boxSizing: 'border-box',
                padding: '7px 9px',
                borderRadius: 8,
                border: `1.8px solid ${theme.bordersAndOutlines}`,
                background: shellPlanes.specular,
                color: textPrimary,
                fontFamily: 'inherit',
                fontWeight: 700,
                marginBottom: 8,
              }}
            />

            <input
              type="text"
              placeholder={`Search your ${playlists.length} playlists to add (${folderModal.selectedIds.length} selected)...`}
              value={folderModal.filter}
              onChange={(e) => setFolderModal({ ...folderModal, filter: e.target.value })}
              style={{
                width: '100%',
                boxSizing: 'border-box',
                padding: '5px 9px',
                borderRadius: 8,
                border: `1.5px solid ${theme.innerBorderColor}`,
                background: shellPlanes.topFace,
                color: textPrimary,
                fontFamily: 'inherit',
                fontSize: 12,
                marginBottom: 8,
              }}
            />

            <div
              className="cupid-scroll-pane"
              style={{
                flex: 1,
                minHeight: 160,
                maxHeight: 250,
                overflowY: 'auto',
                border: `1.5px solid ${theme.innerBorderColor}`,
                borderRadius: 9,
                padding: 6,
                background: shellPlanes.midFace,
                marginBottom: 12,
                display: 'flex',
                flexDirection: 'column',
                gap: 4,
              }}
            >
              {playlists
                .filter((pl) => {
                  const f = folderModal.filter.trim().toLowerCase();
                  return !f || pl.name.toLowerCase().includes(f);
                })
                .map((pl) => {
                  const checked = folderModal.selectedIds.includes(pl.id);
                  return (
                    <button
                      key={`pick-${pl.id}`}
                      type="button"
                      onClick={() => {
                        setFolderModal((cur) => {
                          if (!cur) return cur;
                          const next = cur.selectedIds.includes(pl.id)
                            ? cur.selectedIds.filter((x) => x !== pl.id)
                            : [...cur.selectedIds, pl.id];
                          return { ...cur, selectedIds: next };
                        });
                      }}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 8,
                        padding: '5px 7px',
                        borderRadius: 7,
                        border: `1.4px solid ${
                          checked ? theme.bordersAndOutlines : 'transparent'
                        }`,
                        background: checked ? accentPlanes.topFace : 'transparent',
                        color: textPrimary,
                        fontFamily: 'inherit',
                        fontSize: 12,
                        textAlign: 'left',
                        cursor: 'pointer',
                      }}
                    >
                      <span
                        style={{
                          width: 16,
                          height: 16,
                          borderRadius: 4,
                          border: `1.5px solid ${theme.bordersAndOutlines}`,
                          background: checked ? accentPlanes.midFace : shellPlanes.specular,
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontSize: 11,
                          fontWeight: 700,
                          flexShrink: 0,
                        }}
                      >
                        {checked ? '✓' : ''}
                      </span>
                      <span
                        style={{
                          flex: 1,
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          fontWeight: checked ? 700 : 500,
                        }}
                      >
                        {pl.name}
                      </span>
                      <span style={{ fontSize: 10.5, color: textSecondary }}>
                        {pl.trackCount} songs
                      </span>
                    </button>
                  );
                })}
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button
                type="button"
                onClick={() => setFolderModal(null)}
                style={{
                  padding: '6px 12px',
                  borderRadius: 8,
                  border: `1.6px solid ${theme.bordersAndOutlines}`,
                  background: btnPlanes.topFace,
                  color: textPrimary,
                  fontFamily: 'inherit',
                  cursor: 'pointer',
                }}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  const clean = folderModal.name.trim();
                  if (!clean) return;
                  const chosen = new Set(folderModal.selectedIds);
                  updateFolders((prev) => {
                    // Remove chosen playlists from any other folder so there are no duplicates
                    const stripped = prev.map((f) =>
                      f.id === folderModal.id
                        ? f
                        : { ...f, playlistIds: f.playlistIds.filter((id) => !chosen.has(id)) }
                    );
                    if (folderModal.id) {
                      return stripped.map((f) =>
                        f.id === folderModal.id
                          ? { ...f, name: clean, playlistIds: folderModal.selectedIds }
                          : f
                      );
                    }
                    return [
                      ...stripped,
                      {
                        id: `folder-${Date.now()}`,
                        name: clean,
                        playlistIds: folderModal.selectedIds,
                        collapsed: false,
                      },
                    ];
                  });
                  setFolderModal(null);
                  showToast(
                    `Saved folder "${clean}" (${folderModal.selectedIds.length} playlists) ♥`
                  );
                }}
                style={{
                  padding: '6px 14px',
                  borderRadius: 8,
                  border: `1.8px solid ${theme.bordersAndOutlines}`,
                  background: accentPlanes.midFace,
                  color: ensureContrastText(theme.primaryText, accentPlanes.midFace),
                  fontFamily: 'inherit',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                Save Folder ({folderModal.selectedIds.length})
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Themed Right-Click Context Menu for Tracks & Playlists */}
      {ctxMenu && (
        <div
          data-testid="library-context-menu"
          onClick={(e) => e.stopPropagation()}
          style={{
            position: 'fixed',
            left: Math.min(ctxMenu.x, window.innerWidth - 220),
            top: Math.min(ctxMenu.y, window.innerHeight - 250),
            width: 210,
            background: theme.widgetBackground.primary,
            border: `2.2px solid ${theme.bordersAndOutlines}`,
            borderRadius: 11,
            padding: 6,
            boxShadow: '0 8px 24px rgba(0,0,0,0.34)',
            zIndex: 80,
            display: 'flex',
            flexDirection: 'column',
            gap: 3,
          }}
        >
          {ctxMenu.kind === 'track' ? (
            <>
              {(
                [
                  [
                    '▶ Play Track',
                    () =>
                      void handlePlayPayload(
                        ctxMenu.contextUri
                          ? { contextUri: ctxMenu.contextUri, offsetUri: ctxMenu.track.uri }
                          : { uris: [ctxMenu.track.uri] }
                      ),
                  ],
                  ['+Q Add to Queue', () => void handleAddToQueue(ctxMenu.track)],
                  [
                    likedIds.has(ctxMenu.track.id) ? '♥ Remove from Liked' : '♡ Save to Liked Songs',
                    () => void handleToggleLike(ctxMenu.track.id),
                  ],
                  ['+ Add to Playlist...', () => setAddToPlaylistTrack(ctxMenu.track)],
                  ...(ctxMenu.track.artists[0]?.id
                    ? [
                        [
                          `★ Go to ${ctxMenu.track.artists[0].name}`,
                          () => navigate({ view: 'artist', id: ctxMenu.track.artists[0].id }),
                        ] as [string, () => void],
                      ]
                    : []),
                  ...(ctxMenu.track.albumId
                    ? [
                        [
                          '◉ Go to Album',
                          () => navigate({ view: 'album', id: ctxMenu.track.albumId }),
                        ] as [string, () => void],
                      ]
                    : []),
                  [
                    '🔗 Copy Spotify Link',
                    () => {
                      void getBridge().copyTextToClipboard(
                        `https://open.spotify.com/track/${ctxMenu.track.id}`
                      );
                      showToast('Copied Spotify track link ♥');
                    },
                  ],
                ] as [string, () => void][]
              ).map(([lbl, fn]) => (
                <button
                  key={lbl}
                  type="button"
                  className="cupid-ctx-item"
                  onClick={() => {
                    fn();
                    setCtxMenu(null);
                  }}
                  style={{
                    width: '100%',
                    textAlign: 'left',
                    padding: '6px 9px',
                    borderRadius: 7,
                    border: 'none',
                    background: 'transparent',
                    color: textPrimary,
                    fontFamily: 'inherit',
                    fontSize: 12,
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  {lbl}
                </button>
              ))}
            </>
          ) : (
            <>
              <button
                type="button"
                className="cupid-ctx-item"
                onClick={() => {
                  void handlePlayPayload({ contextUri: ctxMenu.playlist.uri });
                  setCtxMenu(null);
                }}
                style={{
                  width: '100%',
                  textAlign: 'left',
                  padding: '6px 9px',
                  borderRadius: 7,
                  border: 'none',
                  background: 'transparent',
                  color: textPrimary,
                  fontFamily: 'inherit',
                  fontSize: 12,
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                ▶ Play Playlist
              </button>
              <button
                type="button"
                className="cupid-ctx-item"
                onClick={() => {
                  void getBridge().copyTextToClipboard(
                    `https://open.spotify.com/playlist/${ctxMenu.playlist.id}`
                  );
                  showToast('Copied playlist link ♥');
                  setCtxMenu(null);
                }}
                style={{
                  width: '100%',
                  textAlign: 'left',
                  padding: '6px 9px',
                  borderRadius: 7,
                  border: 'none',
                  background: 'transparent',
                  color: textPrimary,
                  fontFamily: 'inherit',
                  fontSize: 12,
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                🔗 Copy Playlist Link
              </button>
              <div style={{ height: 1, background: theme.innerBorderColor, margin: '3px 4px' }} />
              <div style={{ fontSize: 10.5, color: textSecondary, padding: '2px 9px' }}>
                Organize into Folder:
              </div>
              {folders.length === 0 ? (
                <button
                  type="button"
                  className="cupid-ctx-item"
                  onClick={() => {
                    setFolderModal({
                      name: '',
                      selectedIds: [ctxMenu.playlist.id],
                      filter: '',
                    });
                    setCtxMenu(null);
                  }}
                  style={{
                    width: '100%',
                    textAlign: 'left',
                    padding: '6px 9px',
                    borderRadius: 7,
                    border: 'none',
                    background: 'transparent',
                    color: textPrimary,
                    fontFamily: 'inherit',
                    fontSize: 12,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6,
                  }}
                >
                  <ThemedFolderIcon theme={theme} size={14} plus />
                  <span>Create First Folder...</span>
                </button>
              ) : (
                <>
                  {folders.map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      className="cupid-ctx-item"
                      onClick={() => {
                        assignPlaylistToFolder(ctxMenu.playlist.id, f.id);
                        setCtxMenu(null);
                      }}
                      style={{
                        width: '100%',
                        textAlign: 'left',
                        padding: '5px 9px',
                        borderRadius: 7,
                        border: 'none',
                        background: 'transparent',
                        color: textPrimary,
                        fontFamily: 'inherit',
                        fontSize: 12,
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 6,
                      }}
                    >
                      <ThemedFolderIcon theme={theme} size={14} />
                      <span>Move to "{f.name}"</span>
                    </button>
                  ))}
                  <button
                    type="button"
                    className="cupid-ctx-item"
                    onClick={() => {
                      assignPlaylistToFolder(ctxMenu.playlist.id, null);
                      setCtxMenu(null);
                    }}
                    style={{
                      width: '100%',
                      textAlign: 'left',
                      padding: '5px 9px',
                      borderRadius: 7,
                      border: 'none',
                      background: 'transparent',
                      color: textSecondary,
                      fontFamily: 'inherit',
                      fontSize: 11.5,
                      cursor: 'pointer',
                    }}
                  >
                    ↑ Remove from Folder
                  </button>
                </>
              )}
            </>
          )}
        </div>
      )}

      {/* Add Track to Playlist Picker Modal */}
      {addToPlaylistTrack && (
        <div
          onClick={() => setAddToPlaylistTrack(null)}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.4)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 60,
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: 310,
              maxHeight: 340,
              overflowY: 'auto',
              background: theme.widgetBackground.primary,
              border: `2.4px solid ${theme.bordersAndOutlines}`,
              borderRadius: 14,
              padding: 14,
            }}
          >
            <div style={{ fontSize: 14, fontWeight: 700, marginBottom: 8 }}>
              Add "{addToPlaylistTrack.name}" to Playlist
            </div>
            {playlists.map((pl) => (
              <button
                key={pl.id}
                type="button"
                onClick={async () => {
                  const res = await getBridge().libraryAddTracksToPlaylist({
                    playlistId: pl.id,
                    uris: [addToPlaylistTrack.uri],
                  });
                  setAddToPlaylistTrack(null);
                  if (res.ok) {
                    setRefreshNonce((n) => n + 1);
                    showToast(`Added to "${pl.name}" ♥`);
                  } else if (res.error) showToast(res.error);
                }}
                style={{
                  display: 'block',
                  width: '100%',
                  textAlign: 'left',
                  padding: '6px 8px',
                  marginBottom: 5,
                  borderRadius: 7,
                  border: `1.4px solid ${theme.bordersAndOutlines}`,
                  background: btnPlanes.topFace,
                  color: textPrimary,
                  fontFamily: 'inherit',
                  fontSize: 12.5,
                  cursor: 'pointer',
                }}
              >
                ♪ {pl.name}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
