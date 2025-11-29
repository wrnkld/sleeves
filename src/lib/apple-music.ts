// Apple Music API helper
// For now, this is a placeholder that will be implemented in the next step

export interface AlbumResult {
  id: string;
  artistName: string;
  albumTitle: string;
  year?: number;
  artworkUrl?: string;
}

export async function searchAppleMusic(term: string): Promise<AlbumResult[]> {
  // TODO: Implement Apple Music API search in next step
  console.log('Searching Apple Music for:', term);
  return [];
}
