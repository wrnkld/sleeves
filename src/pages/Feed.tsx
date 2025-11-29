import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import AlbumGrid from "@/components/AlbumGrid";

interface Album {
  id: string;
  album_title: string;
  artist_name: string;
  year?: number;
  artwork_url?: string;
}

const Feed = () => {
  const navigate = useNavigate();
  const [username, setUsername] = useState<string>("");
  const [currentAlbums, setCurrentAlbums] = useState<Album[]>([]);

  useEffect(() => {
    loadUserData();
  }, []);

  const loadUserData = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    // Load username
    const { data: profileData } = await supabase
      .from("profiles")
      .select("username")
      .eq("id", user.id)
      .single();

    if (profileData) {
      setUsername(profileData.username);
    }

    // Load current albums
    const { data: currentData } = await supabase
      .from("statuses")
      .select("albums(*)")
      .eq("user_id", user.id)
      .eq("type", "current");

    if (currentData) {
      setCurrentAlbums(currentData.map((s: any) => s.albums).filter(Boolean));
    }
  };

  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold mb-4">
        Welcome back, {username || "user"}
      </h1>
      <p className="text-muted-foreground mb-8">
        Start by searching for albums.
      </p>

      {currentAlbums.length > 0 && (
        <div>
          <h2 className="text-xl font-semibold mb-4">Your Current Albums</h2>
          <AlbumGrid 
            albums={currentAlbums}
            onAlbumClick={(id) => navigate(`/album/${id}`)}
          />
        </div>
      )}
    </div>
  );
};

export default Feed;
