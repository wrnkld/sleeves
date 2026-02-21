/**
 * Shared types for Apple Music API integration.
 */

export interface AlbumSearchResult {
  appleId: string;
  artistName: string;
  albumTitle: string;
  year?: number;
  artworkUrl?: string;
}

export interface ArtistSearchResult {
  artistId: string;
  name: string;
  genre?: string;
  albumCount?: number;
  artworkUrl?: string;
}

export interface ArtistInfo {
  artistId: string;
  name: string;
  genre?: string;
}

export interface ArtistPageData {
  artist: ArtistInfo | null;
  albums: AlbumSearchResult[];
}

export interface AlbumDetails {
  appleId: string;
  artistName: string;
  albumTitle: string;
  year?: number;
  artworkUrl?: string;
  editorialNotes?: string;
  recordLabel?: string | null;
  appleMusicUrl?: string | null;
  contentRating?: string | null;
  tracks: AlbumTrack[];
}

export interface AlbumTrack {
  id: string;
  name: string;
  durationMs: number;
  trackNumber: number;
  previewUrl: string | null;
}

/** Shape of the Apple Music search API response from the edge function. */
export interface AppleMusicSearchPayload {
  results?: {
    albums?: { data?: AppleMusicItem[] };
    songs?: { data?: AppleMusicSongItem[] };
    artists?: { data?: AppleMusicArtistItem[] };
  };
}

export interface AppleMusicItem {
  id: string;
  attributes: {
    artistName: string;
    name: string;
    releaseDate?: string;
    artwork?: { url?: string };
  };
}

export interface AppleMusicSongItem {
  id: string;
  relationships?: {
    albums?: { data?: AppleMusicItem[] };
  };
}

export interface AppleMusicArtistItem {
  id: string;
  attributes: {
    name: string;
    genreNames?: string[];
    artwork?: { url?: string };
  };
  relationships?: {
    albums?: { data?: unknown[] };
  };
}
