import { useParams, useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import { getArtistInfo, getArtistAlbums, AlbumSearchResult, ArtistInfo } from "@/lib/apple-music";
import { supabase } from "@/integrations/supabase/client";
import AlbumCard from "@/components/AlbumCard";
import { useToast } from "@/hooks/use-toast";

const Artist = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [artist, setArtist] = useState<ArtistInfo | null>(null);
  const [albums, setAlbums] = useState<AlbumSearchResult[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (id) {
      loadArtist();
    }
  }, [id]);

  const loadArtist = async () => {
    if (!id) return;

    setLoading(true);
    try {
      const [artistInfo, artistAlbums] = await Promise.all([
        getArtistInfo(id),
        getArtistAlbums(id),
      ]);

      setArtist(artistInfo);
      setAlbums(artistAlbums);
    } catch (error) {
      console.error("Error loading artist:", error);
      toast({
        title: "Error",
        description: "Could not load artist information",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleAlbumClick = async (album: AlbumSearchResult) => {
    try {
      // Upsert album to database
      const { data, error } = await supabase
        .from("albums")
        .upsert(
          {
            apple_music_id: album.appleId,
            artist_name: album.artistName,
            album_title: album.albumTitle,
            year: album.year,
            artwork_url: album.artworkUrl,
          },
          {
            onConflict: "apple_music_id",
          }
        )
        .select()
        .single();

      if (error) throw error;

      if (data) {
        navigate(`/album/${data.id}`);
      }
    } catch (error) {
      console.error("Error saving album:", error);
      toast({
        title: "Error",
        description: "Could not save album. Please try again.",
        variant: "destructive",
      });
    }
  };

  if (loading) {
    return (
      <div className="p-8">
        <p>Loading...</p>
      </div>
    );
  }

  if (!artist) {
    return (
      <div className="p-8">
        <p>Artist not found</p>
      </div>
    );
  }

  return (
    <div className="p-8">
      <div className="mb-8">
        <div className="flex gap-6 items-start">
          <div className="w-48 h-48 bg-muted flex-shrink-0 flex items-center justify-center text-muted-foreground">
            Artist Image
          </div>
          <div>
            <h1 className="text-3xl font-bold mb-2">{artist.name}</h1>
            {artist.genre && (
              <p className="text-muted-foreground">{artist.genre}</p>
            )}
          </div>
        </div>
      </div>

      <div>
        <h2 className="text-xl font-semibold mb-4">Albums</h2>
        {albums.length === 0 ? (
          <div className="text-center text-muted-foreground py-8">
            No albums available
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {albums.map((album) => (
              <AlbumCard
                key={album.appleId}
                id={album.appleId}
                title={album.albumTitle}
                artistName={album.artistName}
                year={album.year}
                coverUrl={album.artworkUrl}
                onClick={() => handleAlbumClick(album)}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Artist;
