/**
 * Apple Music API integration via Supabase Edge Functions.
 *
 * Re-exports all public functions and types from sub-modules.
 */

export type {
  AlbumSearchResult,
  ArtistSearchResult,
  ArtistInfo,
  ArtistPageData,
  AlbumDetails,
  AlbumTrack,
} from "./types";

export { searchAlbums, searchArtists, searchAppleCatalog } from "./search";
export { getArtistInfo, getArtistAlbums, getArtistPage } from "./artist";
export { getAlbumDetails, getTopCharts } from "./album";
