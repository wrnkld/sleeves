// Apple Music API helper (via edge function)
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

export async function searchAlbums(term: string): Promise<AlbumSearchResult[]> {
  if (!term.trim()) return [];

  try {
    const data = await callAppleMusicAPI({ action: 'search', searchTerm: term });
    
    const albums = data.results?.albums?.data || [];
    return albums.map((item: any) => ({
      appleId: item.id,
      artistName: item.attributes.artistName,
      albumTitle: item.attributes.name,
      year: item.attributes.releaseDate ? new Date(item.attributes.releaseDate).getFullYear() : undefined,
      artworkUrl: item.attributes.artwork?.url?.replace('{w}x{h}', '600x600'),
    }));
  } catch (error) {
    console.error('Error searching albums:', error);
    return [];
  }
}

export async function searchArtists(term: string): Promise<ArtistSearchResult[]> {
  if (!term.trim()) return [];

  try {
    const data = await callAppleMusicAPI({ action: 'search', searchTerm: term });
    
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

export async function getNewReleases(): Promise<AlbumSearchResult[]> {
  try {
    const data = await callAppleMusicAPI({ action: 'newReleases' });
    
    const albums = data.results?.albums?.[0]?.data || [];
    return albums.map((item: any) => ({
      appleId: item.id,
      artistName: item.attributes.artistName,
      albumTitle: item.attributes.name,
      year: item.attributes.releaseDate ? new Date(item.attributes.releaseDate).getFullYear() : undefined,
      artworkUrl: item.attributes.artwork?.url?.replace('{w}x{h}', '600x600'),
    }));
  } catch (error) {
    console.error('Error fetching new releases:', error);
    return [];
  }
}

// New function to get album details with tracks and editorial notes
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
      })) || [],
    };
  } catch (error) {
    console.error('Error fetching album details:', error);
    return null;
  }
}
