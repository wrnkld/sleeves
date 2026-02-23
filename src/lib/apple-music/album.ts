/**
 * Album details and charts functions.
 */

import { callAppleMusicAPI } from "./api";
import type { AlbumSearchResult, AlbumDetails } from "./types";

/**
 * Fetches top charting albums from Apple Music.
 */
export async function getTopCharts(): Promise<AlbumSearchResult[]> {
  try {
    const data = await callAppleMusicAPI({ action: "topCharts" });
    const albums = data.results?.albums?.[0]?.data || [];
    return albums.map((item: any) => ({
      appleId: item.id,
      artistName: item.attributes.artistName,
      albumTitle: item.attributes.name,
      year: item.attributes.releaseDate ? new Date(item.attributes.releaseDate).getFullYear() : undefined,
      artworkUrl: item.attributes.artwork?.url?.replace("{w}x{h}", "600x600"),
    }));
  } catch (error) {
    console.error("Error fetching top charts:", error);
    return [];
  }
}

/**
 * Fetches detailed album information including tracks and editorial notes.
 */
export async function getAlbumDetails(albumId: string): Promise<AlbumDetails | null> {
  try {
    const data = await callAppleMusicAPI({ action: "getAlbum", albumId });
    const album = data.data?.[0];
    if (!album) return null;

    return {
      appleId: album.id,
      artistName: album.attributes.artistName,
      albumTitle: album.attributes.name,
      year: album.attributes.releaseDate ? new Date(album.attributes.releaseDate).getFullYear() : undefined,
      artworkUrl: album.attributes.artwork?.url?.replace("{w}x{h}", "1200x1200"),
      editorialNotes: album.attributes.editorialNotes?.standard || album.attributes.editorialNotes?.short,
      recordLabel: album.attributes.recordLabel || null,
      appleMusicUrl: album.attributes.url || null,
      contentRating: album.attributes.contentRating || null,
      tracks:
        album.relationships?.tracks?.data?.map((track: any) => ({
          id: track.id,
          name: track.attributes.name,
          durationMs: track.attributes.durationInMillis,
          trackNumber: track.attributes.trackNumber,
          previewUrl: track.attributes.previews?.[0]?.url || null,
        })) || [],
    };
  } catch (error) {
    console.error("Error fetching album details:", error);
    return null;
  }
}
