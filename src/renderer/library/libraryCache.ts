import {
  SpotifyAlbumDetail,
  SpotifyAlbumSummary,
  SpotifyArtistDetail,
  SpotifyArtistSummary,
  SpotifyHomeFeed,
  SpotifyPlaylistDetail,
  SpotifyPlaylistSummary,
  SpotifyQueueState,
  SpotifyTrackItem,
} from '../../shared/types';

/**
 * Module-level stale-while-revalidate cache that survives Room <-> Bookcase
 * view transitions so opening the Spotify Music Library and navigating between
 * Home, Playlists, Liked Songs, Albums, and Artists renders INSTANTLY (0ms)
 * while quietly syncing fresh data in the background!
 */
export interface LibraryMemoryCache {
  homeFeed: SpotifyHomeFeed | null;
  playlists: SpotifyPlaylistSummary[];
  likedSongs: SpotifyTrackItem[];
  savedAlbums: SpotifyAlbumSummary[];
  followedArtists: SpotifyArtistSummary[];
  playlistDetails: Map<string, SpotifyPlaylistDetail>;
  albumDetails: Map<string, SpotifyAlbumDetail>;
  artistDetails: Map<string, SpotifyArtistDetail>;
  queueState: SpotifyQueueState;
  likedIds: Set<string>;
  lastWarmedAt: number;
}

export const libraryCache: LibraryMemoryCache = {
  homeFeed: null,
  playlists: [],
  likedSongs: [],
  savedAlbums: [],
  followedArtists: [],
  playlistDetails: new Map(),
  albumDetails: new Map(),
  artistDetails: new Map(),
  queueState: { currentlyPlaying: null, queue: [] },
  likedIds: new Set(),
  lastWarmedAt: 0,
};

export function clearLibraryCache(): void {
  libraryCache.homeFeed = null;
  libraryCache.playlists = [];
  libraryCache.likedSongs = [];
  libraryCache.savedAlbums = [];
  libraryCache.followedArtists = [];
  libraryCache.playlistDetails.clear();
  libraryCache.albumDetails.clear();
  libraryCache.artistDetails.clear();
  libraryCache.queueState = { currentlyPlaying: null, queue: [] };
  libraryCache.likedIds.clear();
  libraryCache.lastWarmedAt = 0;
}
