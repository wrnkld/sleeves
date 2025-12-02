// iTunes Search API helper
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

export async function searchAlbums(term: string): Promise<AlbumSearchResult[]> {
  if (!term.trim()) return [];

  try {
    const response = await fetch(
      `https://itunes.apple.com/search?term=${encodeURIComponent(term)}&entity=album&limit=25`
    );
    
    if (!response.ok) {
      throw new Error('iTunes API request failed');
    }

    const data = await response.json();
    
    return data.results.map((item: any) => ({
      appleId: String(item.collectionId),
      artistName: item.artistName,
      albumTitle: item.collectionName,
      year: item.releaseDate ? new Date(item.releaseDate).getFullYear() : undefined,
      artworkUrl: item.artworkUrl100?.replace('100x100', '600x600') || item.artworkUrl100,
    }));
  } catch (error) {
    console.error('Error searching iTunes:', error);
    return [];
  }
}

export async function searchArtists(term: string): Promise<ArtistSearchResult[]> {
  if (!term.trim()) return [];

  try {
    const response = await fetch(
      `https://itunes.apple.com/search?term=${encodeURIComponent(term)}&entity=musicArtist&limit=25`
    );
    
    if (!response.ok) {
      throw new Error('iTunes API request failed');
    }

    const data = await response.json();
    
    return data.results.map((item: any) => ({
      artistId: String(item.artistId),
      name: item.artistName,
      genre: item.primaryGenreName,
    }));
  } catch (error) {
    console.error('Error searching artists:', error);
    return [];
  }
}

export async function getArtistInfo(artistId: string): Promise<ArtistInfo | null> {
  try {
    const response = await fetch(
      `https://itunes.apple.com/lookup?id=${artistId}&entity=album&limit=1`
    );
    
    if (!response.ok) {
      throw new Error('iTunes API request failed');
    }

    const data = await response.json();
    
    if (data.results && data.results.length > 0) {
      const artist = data.results[0];
      return {
        artistId: String(artist.artistId),
        name: artist.artistName,
        genre: artist.primaryGenreName,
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
    const response = await fetch(
      `https://itunes.apple.com/lookup?id=${artistId}&entity=album&limit=200`
    );
    
    if (!response.ok) {
      throw new Error('iTunes API request failed');
    }

    const data = await response.json();
    
    // First result is the artist info, rest are albums
    const albums = data.results.slice(1);
    
    return albums.map((item: any) => ({
      appleId: String(item.collectionId),
      artistName: item.artistName,
      albumTitle: item.collectionName,
      year: item.releaseDate ? new Date(item.releaseDate).getFullYear() : undefined,
      artworkUrl: item.artworkUrl100?.replace('100x100', '600x600') || item.artworkUrl100,
    }));
  } catch (error) {
    console.error('Error fetching artist albums:', error);
    return [];
  }
}

export async function getNewReleases(): Promise<AlbumSearchResult[]> {
  try {
    const response = await fetch(
      `https://itunes.apple.com/us/rss/topalbums/limit=25/json`
    );
    
    if (!response.ok) {
      throw new Error('iTunes API request failed');
    }

    const data = await response.json();
    
    return data.feed.entry.map((item: any) => ({
      appleId: item.id.attributes['im:id'],
      artistName: item['im:artist'].label,
      albumTitle: item['im:name'].label,
      year: item['im:releaseDate'] ? new Date(item['im:releaseDate'].label).getFullYear() : undefined,
      artworkUrl: item['im:image']?.[2]?.label?.replace('170x170', '600x600') || item['im:image']?.[2]?.label,
    }));
  } catch (error) {
    console.error('Error fetching new releases:', error);
    return [];
  }
}
