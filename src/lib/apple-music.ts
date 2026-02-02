/**
 * Apple Music API integration via Supabase Edge Functions.
 * 
 * All Apple Music API calls go through a Supabase Edge Function to:
 * - Keep API keys secure (server-side only)
 * - Handle CORS
 * - Provide a consistent interface
 * 
 * The edge function handles authentication with Apple Music API and returns
 * standardized data structures.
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
}

export interface ArtistInfo {
  artistId: string;
  name: string;
  genre?: string;
}

const APPLE_MUSIC_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/apple-music`;

/**
 * Internal helper to call the Apple Music API via Supabase Edge Function.
 * 
 * @param body - Request body containing action and parameters
 * @returns Promise resolving to API response data
 * @throws Error if API request fails
 */
async function callAppleMusicAPI(body: Record<string, string>) {
  const response = await fetch(APPLE_MUSIC_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  
  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Unknown error' }));
    throw new Error(error.error || `API request failed: ${response.status}`);
  }
  
  return response.json();
}

// In-memory cache for search results to avoid duplicate API calls
let lastSearchTerm = '';
let lastSearchData: any = null;

async function getCachedSearchData(term: string) {
  if (term === lastSearchTerm && lastSearchData) {
    return lastSearchData;
  }
  const data = await callAppleMusicAPI({ action: 'search', searchTerm: term });
  lastSearchTerm = term;
  lastSearchData = data;
  return data;
}

/**
 * Searches for albums on Apple Music.
 * 
 * @param term - Search query string
 * @returns Array of album search results, or empty array on error
 */
export async function searchAlbums(term: string): Promise<AlbumSearchResult[]> {
  if (!term.trim()) return [];

  try {
    const data = await getCachedSearchData(term);
    
    // Get albums from direct album search
    const directAlbums = data.results?.albums?.data || [];
    const albumResults: AlbumSearchResult[] = directAlbums.map((item: any) => ({
      appleId: item.id,
      artistName: item.attributes.artistName,
      albumTitle: item.attributes.name,
      year: item.attributes.releaseDate ? new Date(item.attributes.releaseDate).getFullYear() : undefined,
      artworkUrl: item.attributes.artwork?.url?.replace('{w}x{h}', '600x600'),
    }));
    
    // Get albums from song search results (songs matching the search term)
    const songs = data.results?.songs?.data || [];
    const songAlbums: AlbumSearchResult[] = [];
    const seenAlbumIds = new Set(albumResults.map(a => a.appleId));
    
    for (const song of songs) {
      const album = song.relationships?.albums?.data?.[0];
      if (album && !seenAlbumIds.has(album.id)) {
        seenAlbumIds.add(album.id);
        songAlbums.push({
          appleId: album.id,
          artistName: album.attributes.artistName,
          albumTitle: album.attributes.name,
          year: album.attributes.releaseDate ? new Date(album.attributes.releaseDate).getFullYear() : undefined,
          artworkUrl: album.attributes.artwork?.url?.replace('{w}x{h}', '600x600'),
        });
      }
    }
    
    // Return direct album matches first, then albums found via songs
    return [...albumResults, ...songAlbums];
  } catch (error) {
    console.error('Error searching albums:', error);
    return [];
  }
}

/**
 * Searches for artists on Apple Music.
 * 
 * @param term - Search query string
 * @returns Array of artist search results, or empty array on error
 */
export async function searchArtists(term: string): Promise<ArtistSearchResult[]> {
  if (!term.trim()) return [];

  try {
    const data = await getCachedSearchData(term);
    
    const artists = data.results?.artists?.data || [];
    return artists.map((item: any) => ({
      artistId: item.id,
      name: item.attributes.name,
      genre: item.attributes.genreNames?.[0],
    }));
  } catch (error) {
    console.error('Error searching artists:', error);
    return [];
  }
}

/**
 * Fetches detailed information about a specific artist.
 * 
 * @param artistId - Apple Music artist ID
 * @returns Artist info object, or null if not found or on error
 */
export async function getArtistInfo(artistId: string): Promise<ArtistInfo | null> {
  try {
    const data = await callAppleMusicAPI({ action: 'getArtist', artistId });
    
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
    console.error('Error fetching artist info:', error);
    return null;
  }
}

/**
 * Fetches all albums by a specific artist.
 * 
 * @param artistId - Apple Music artist ID
 * @returns Array of albums by the artist, or empty array on error
 */
export async function getArtistAlbums(artistId: string): Promise<AlbumSearchResult[]> {
  try {
    const data = await callAppleMusicAPI({ action: 'getArtistAlbums', artistId });
    
    const albums = data.data || [];
    return albums.map((item: any) => ({
      appleId: item.id,
      artistName: item.attributes.artistName,
      albumTitle: item.attributes.name,
      year: item.attributes.releaseDate ? new Date(item.attributes.releaseDate).getFullYear() : undefined,
      artworkUrl: item.attributes.artwork?.url?.replace('{w}x{h}', '600x600'),
    }));
  } catch (error) {
    console.error('Error fetching artist albums:', error);
    return [];
  }
}

/**
 * Fetches top charting albums from Apple Music.
 * 
 * @returns Array of top chart albums, or empty array on error
 */
export async function getTopCharts(): Promise<AlbumSearchResult[]> {
  try {
    const data = await callAppleMusicAPI({ action: 'topCharts' });
    
    const albums = data.results?.albums?.[0]?.data || [];
    return albums.map((item: any) => ({
      appleId: item.id,
      artistName: item.attributes.artistName,
      albumTitle: item.attributes.name,
      year: item.attributes.releaseDate ? new Date(item.attributes.releaseDate).getFullYear() : undefined,
      artworkUrl: item.attributes.artwork?.url?.replace('{w}x{h}', '600x600'),
    }));
  } catch (error) {
    console.error('Error fetching top charts:', error);
    return [];
  }
}

/**
 * Fetches detailed album information including tracks and editorial notes.
 * 
 * This is used on album detail pages to show:
 * - Editorial notes (Apple Music's description)
 * - Track listing with durations
 * 
 * @param albumId - Apple Music album ID
 * @returns Album details object with tracks and notes, or null on error
 */
export async function getAlbumDetails(albumId: string) {
  try {
    const data = await callAppleMusicAPI({ action: 'getAlbum', albumId });
    
    const album = data.data?.[0];
    if (!album) return null;
    
    return {
      appleId: album.id,
      artistName: album.attributes.artistName,
      albumTitle: album.attributes.name,
      year: album.attributes.releaseDate ? new Date(album.attributes.releaseDate).getFullYear() : undefined,
      artworkUrl: album.attributes.artwork?.url?.replace('{w}x{h}', '600x600'),
      editorialNotes: album.attributes.editorialNotes?.standard || album.attributes.editorialNotes?.short,
      tracks: album.relationships?.tracks?.data?.map((track: any) => ({
        id: track.id,
        name: track.attributes.name,
        durationMs: track.attributes.durationInMillis,
        trackNumber: track.attributes.trackNumber,
        previewUrl: track.attributes.previews?.[0]?.url || null,
      })) || [],
    };
  } catch (error) {
    console.error('Error fetching album details:', error);
    return null;
  }
}
