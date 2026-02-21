/**
 * Search-related Apple Music functions.
 */

import { callAppleMusicAPI } from "./api";
import type {
  AlbumSearchResult,
  ArtistSearchResult,
  AppleMusicSearchPayload,
} from "./types";

// In-memory cache for search results to avoid duplicate API calls
let lastSearchTerm = "";
let lastSearchData: AppleMusicSearchPayload | null = null;

async function getCachedSearchData(term: string): Promise<AppleMusicSearchPayload> {
  if (term === lastSearchTerm && lastSearchData) {
    return lastSearchData;
  }
  const data = await callAppleMusicAPI({ action: "search", searchTerm: term });
  lastSearchTerm = term;
  lastSearchData = data;
  return data;
}

function parseAlbumItem(item: { id: string; attributes: { artistName: string; name: string; releaseDate?: string; artwork?: { url?: string } } }): AlbumSearchResult {
  return {
    appleId: item.id,
    artistName: item.attributes.artistName,
    albumTitle: item.attributes.name,
    year: item.attributes.releaseDate ? new Date(item.attributes.releaseDate).getFullYear() : undefined,
    artworkUrl: item.attributes.artwork?.url?.replace("{w}x{h}", "600x600"),
  };
}

/**
 * Searches for albums on Apple Music.
 */
export async function searchAlbums(term: string): Promise<AlbumSearchResult[]> {
  if (!term.trim()) return [];

  try {
    const data = await getCachedSearchData(term);
    const directAlbums = (data.results?.albums?.data || []).filter(item => !(item as any).attributes?.isSingle);
    const albumResults = directAlbums.map(parseAlbumItem);

    const songs = data.results?.songs?.data || [];
    const seenAlbumIds = new Set(albumResults.map((a) => a.appleId));
    const songAlbums: AlbumSearchResult[] = [];

    for (const song of songs) {
      const album = song.relationships?.albums?.data?.[0];
      if (album && !seenAlbumIds.has(album.id)) {
        seenAlbumIds.add(album.id);
        songAlbums.push(parseAlbumItem(album));
      }
    }

    return [...albumResults, ...songAlbums];
  } catch (error) {
    console.error("Error searching albums:", error);
    return [];
  }
}

/**
 * Searches for artists on Apple Music.
 */
export async function searchArtists(term: string): Promise<ArtistSearchResult[]> {
  if (!term.trim()) return [];

  try {
    const data = await getCachedSearchData(term);
    const artists = data.results?.artists?.data || [];
    return artists.map((item) => ({
      artistId: item.id,
      name: item.attributes.name,
      genre: item.attributes.genreNames?.[0],
    }));
  } catch (error) {
    console.error("Error searching artists:", error);
    return [];
  }
}

/**
 * Searches Apple Music and returns both albums and artists in a single call.
 * Consolidates the logic previously duplicated in Search.tsx.
 */
export async function searchAppleCatalog(term: string): Promise<{
  albums: AlbumSearchResult[];
  artists: ArtistSearchResult[];
}> {
  if (!term.trim()) return { albums: [], artists: [] };

  const data = await getCachedSearchData(term);

  // Albums (direct matches)
  const directAlbums = (data.results?.albums?.data || []).filter(item => !(item as any).attributes?.isSingle);
  const albumResults = directAlbums.map(parseAlbumItem);

  // Albums (from song matches)
  const songs = data.results?.songs?.data || [];
  const seenAlbumIds = new Set(albumResults.map((a) => a.appleId));
  const songAlbums: AlbumSearchResult[] = [];
  for (const song of songs) {
    const album = song.relationships?.albums?.data?.[0];
    if (album && !seenAlbumIds.has(album.id)) {
      seenAlbumIds.add(album.id);
      songAlbums.push(parseAlbumItem(album));
    }
  }

  // Artists
  const artistsRaw = data.results?.artists?.data || [];
  const artists: ArtistSearchResult[] = artistsRaw.map((item) => ({
    artistId: item.id,
    name: item.attributes.name,
    genre: item.attributes.genreNames?.[0],
    albumCount: item.relationships?.albums?.data?.length || 0,
    artworkUrl: item.attributes.artwork?.url?.replace("{w}x{h}", "600x600"),
  }));

  return { albums: [...albumResults, ...songAlbums], artists };
}
