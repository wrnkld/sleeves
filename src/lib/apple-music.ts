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
    // Check if the search term is a year (4 digits)
    const isYearSearch = /^\d{4}$/.test(term.trim());
    const targetYear = isYearSearch ? parseInt(term.trim()) : null;

    // For year searches, we need to search broadly and filter by year
    // Make multiple searches to get a good pool of results
    if (isYearSearch) {
      const searchTerms = [
        'a', 'the', 'love', 'life', 'time', 'night', 'day', 'world', 'heart', 'soul',
        'rock', 'pop', 'alternative', 'electronic', 'jazz', 'hip hop', 'indie', 'metal',
        'country', 'r&b', 'blues', 'folk', 'punk', 'dance', 'reggae', 'soul', 'funk',
        'best', 'greatest', 'live', 'acoustic', 'remix', 'deluxe'
      ];
      const allResults: any[] = [];

      // Search with multiple terms in parallel
      await Promise.all(
        searchTerms.map(async (searchTerm) => {
          const response = await fetch(
            `https://itunes.apple.com/search?term=${encodeURIComponent(searchTerm)}&entity=album&limit=200`
          );
          if (response.ok) {
            const data = await response.json();
            allResults.push(...data.results);
          }
        })
      );

      // Filter by year and remove duplicates
      const yearFilteredResults = allResults
        .filter((item: any) => {
          const itemYear = item.releaseDate ? new Date(item.releaseDate).getFullYear() : null;
          return itemYear === targetYear;
        })
        .reduce((unique: any[], item: any) => {
          if (!unique.find((u: any) => u.collectionId === item.collectionId)) {
            unique.push(item);
          }
          return unique;
        }, [])
        .slice(0, 100); // Limit to 100 results

      return yearFilteredResults.map((item: any) => ({
        appleId: String(item.collectionId),
        artistName: item.artistName,
        albumTitle: item.collectionName,
        year: item.releaseDate ? new Date(item.releaseDate).getFullYear() : undefined,
        artworkUrl: item.artworkUrl100?.replace('100x100', '600x600') || item.artworkUrl100,
      }));
    }

    // Regular text search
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
