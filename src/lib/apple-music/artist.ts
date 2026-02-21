/**
 * Artist-related Apple Music functions.
 */

import { callAppleMusicAPI } from "./api";
import type { AlbumSearchResult, ArtistInfo, ArtistPageData } from "./types";

// Simple in-memory cache for artist pages.
const artistPageCache = new Map<string, { expiresAt: number; data: ArtistPageData }>();

function getCachedArtistPage(artistId: string): ArtistPageData | null {
  const hit = artistPageCache.get(artistId);
  if (!hit) return null;
  if (Date.now() > hit.expiresAt) {
    artistPageCache.delete(artistId);
    return null;
  }
  return hit.data;
}

function setCachedArtistPage(artistId: string, data: ArtistPageData, ttlMs: number) {
  artistPageCache.set(artistId, { data, expiresAt: Date.now() + ttlMs });
}

/**
 * Fetches detailed information about a specific artist.
 */
export async function getArtistInfo(artistId: string): Promise<ArtistInfo | null> {
  try {
    const data = await callAppleMusicAPI({ action: "getArtist", artistId });
    const artist = data.data?.[0];
    if (artist) {
      return {
        artistId: artist.id,
        name: artist.attributes.name,
        genre: artist.attributes.genreNames?.[0],
      };
    }
    return null;
  } catch (error) {
    console.error("Error fetching artist info:", error);
    return null;
  }
}

/**
 * Fetches all albums by a specific artist.
 */
export async function getArtistAlbums(artistId: string): Promise<AlbumSearchResult[]> {
  try {
    const data = await callAppleMusicAPI({ action: "getArtistAlbums", artistId });
    const albums = (data.data || []).filter((item: any) => !item.attributes?.isSingle);
    return albums.map((item: any) => ({
      appleId: item.id,
      artistName: item.attributes.artistName,
      albumTitle: item.attributes.name,
      year: item.attributes.releaseDate ? new Date(item.attributes.releaseDate).getFullYear() : undefined,
      artworkUrl: item.attributes.artwork?.url?.replace("{w}x{h}", "600x600"),
    }));
  } catch (error) {
    console.error("Error fetching artist albums:", error);
    return [];
  }
}

/**
 * Fetches artist info + albums in a single backend invocation.
 */
export async function getArtistPage(artistId: string): Promise<ArtistPageData> {
  const cached = getCachedArtistPage(artistId);
  if (cached) return cached;

  try {
    const data = await callAppleMusicAPI({ action: "getArtistPage", artistId });

    const artistRaw = data.artist?.data?.[0];
    const albumsRaw = (data.albums?.data || []).filter((item: any) => !item.attributes?.isSingle);

    const artist: ArtistInfo | null = artistRaw
      ? {
          artistId: artistRaw.id,
          name: artistRaw.attributes.name,
          genre: artistRaw.attributes.genreNames?.[0],
        }
      : null;

    const albums: AlbumSearchResult[] = albumsRaw.map((item: any) => ({
      appleId: item.id,
      artistName: item.attributes.artistName,
      albumTitle: item.attributes.name,
      year: item.attributes.releaseDate ? new Date(item.attributes.releaseDate).getFullYear() : undefined,
      artworkUrl: item.attributes.artwork?.url?.replace("{w}x{h}", "600x600"),
    }));

    const result: ArtistPageData = { artist, albums };
    setCachedArtistPage(artistId, result, 10 * 60 * 1000);
    return result;
  } catch (error) {
    console.error("Error fetching artist page:", error);
    return { artist: null, albums: [] };
  }
}
