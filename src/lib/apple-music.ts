// iTunes Search API helper
export interface AlbumSearchResult {
  appleId: string;
  artistName: string;
  albumTitle: string;
  year?: number;
  artworkUrl?: string;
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
