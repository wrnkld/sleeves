import { useParams } from "react-router-dom";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";

interface Album {
  id: string;
  album_title: string;
  artist_name: string;
  year?: number;
  artwork_url?: string;
}

const Album = () => {
  const { id } = useParams();
  const { toast } = useToast();
  const [album, setAlbum] = useState<Album | null>(null);
  const [loading, setLoading] = useState(true);
  const [isFavorite, setIsFavorite] = useState(false);
  const [isCurrent, setIsCurrent] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);

  useEffect(() => {
    loadAlbum();
    checkAuthAndStatuses();
  }, [id]);

  const loadAlbum = async () => {
    try {
      const { data, error } = await supabase
        .from("albums")
        .select("*")
        .eq("id", id)
        .single();

      if (error) throw error;
      setAlbum(data);
    } catch (error) {
      console.error("Error loading album:", error);
      toast({
        title: "Error",
        description: "Could not load album",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const checkAuthAndStatuses = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    setUserId(user.id);

    // Check favorite status
    const { data: favoriteData } = await supabase
      .from("statuses")
      .select("*")
      .eq("user_id", user.id)
      .eq("album_id", id)
      .eq("type", "favorite")
      .maybeSingle();

    setIsFavorite(!!favoriteData);

    // Check current status
    const { data: currentData } = await supabase
      .from("statuses")
      .select("*")
      .eq("user_id", user.id)
      .eq("album_id", id)
      .eq("type", "current")
      .maybeSingle();

    setIsCurrent(!!currentData);
  };

  const toggleFavorite = async () => {
    if (!userId || !id) return;

    try {
      if (isFavorite) {
        // Remove favorite
        await supabase
          .from("statuses")
          .delete()
          .eq("user_id", userId)
          .eq("album_id", id)
          .eq("type", "favorite");
        
        setIsFavorite(false);
        toast({ title: "Removed from favorites" });
      } else {
        // Add favorite
        await supabase
          .from("statuses")
          .insert({
            user_id: userId,
            album_id: id,
            type: "favorite",
          });
        
        setIsFavorite(true);
        toast({ title: "Added to favorites" });
      }
    } catch (error) {
      console.error("Error toggling favorite:", error);
      toast({
        title: "Error",
        description: "Could not update favorite status",
        variant: "destructive",
      });
    }
  };

  const toggleCurrent = async () => {
    if (!userId || !id) return;

    try {
      if (isCurrent) {
        // Remove current
        await supabase
          .from("statuses")
          .delete()
          .eq("user_id", userId)
          .eq("album_id", id)
          .eq("type", "current");
        
        setIsCurrent(false);
        toast({ title: "Removed from current" });
      } else {
        // Add current
        await supabase
          .from("statuses")
          .insert({
            user_id: userId,
            album_id: id,
            type: "current",
          });
        
        setIsCurrent(true);
        toast({ title: "Added to current" });
      }
    } catch (error) {
      console.error("Error toggling current:", error);
      toast({
        title: "Error",
        description: "Could not update current status",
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

  if (!album) {
    return (
      <div className="p-8">
        <p>Album not found</p>
      </div>
    );
  }

  return (
    <div className="p-8">
      <div className="max-w-2xl">
        <div className="flex gap-6 mb-6">
          <div className="w-48 h-48 bg-muted flex-shrink-0">
            {album.artwork_url ? (
              <img
                src={album.artwork_url}
                alt={`${album.album_title} by ${album.artist_name}`}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-muted-foreground">
                No cover
              </div>
            )}
          </div>

          <div className="flex-1 space-y-2">
            <p className="text-muted-foreground">{album.artist_name}</p>
            <h1 className="text-2xl font-bold">{album.album_title}</h1>
            <p className="text-muted-foreground">{album.year || "—"}</p>

            {userId && (
              <div className="flex gap-2 pt-4">
                <Button
                  variant={isFavorite ? "default" : "outline"}
                  onClick={toggleFavorite}
                >
                  {isFavorite ? "Favorited" : "Favorite"}
                </Button>
                <Button
                  variant={isCurrent ? "default" : "outline"}
                  onClick={toggleCurrent}
                >
                  {isCurrent ? "Current" : "Mark Current"}
                </Button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Album;
