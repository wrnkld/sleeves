import { useParams, useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import AlbumGrid from "@/components/AlbumGrid";

interface Profile {
  id: string;
  username: string;
  bio?: string;
}

interface Album {
  id: string;
  album_title: string;
  artist_name: string;
  year?: number;
  artwork_url?: string;
}

const Profile = () => {
  const { username } = useParams();
  const navigate = useNavigate();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [favorites, setFavorites] = useState<Album[]>([]);
  const [current, setCurrent] = useState<Album[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadProfile();
  }, [username]);

  const loadProfile = async () => {
    try {
      // Load profile
      const { data: profileData, error: profileError } = await supabase
        .from("profiles")
        .select("*")
        .eq("username", username)
        .single();

      if (profileError) throw profileError;
      setProfile(profileData);

      // Load favorites
      const { data: favoritesData, error: favoritesError } = await supabase
        .from("statuses")
        .select("albums(*)")
        .eq("user_id", profileData.id)
        .eq("type", "favorite");

      if (!favoritesError && favoritesData) {
        setFavorites(favoritesData.map((s: any) => s.albums).filter(Boolean));
      }

      // Load current
      const { data: currentData, error: currentError } = await supabase
        .from("statuses")
        .select("albums(*)")
        .eq("user_id", profileData.id)
        .eq("type", "current");

      if (!currentError && currentData) {
        setCurrent(currentData.map((s: any) => s.albums).filter(Boolean));
      }
    } catch (error) {
      console.error("Error loading profile:", error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="p-8">
        <p>Loading...</p>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="p-8">
        <p>Profile not found</p>
      </div>
    );
  }

  return (
    <div className="p-8">
      <div className="mb-8">
        <div className="flex items-start gap-4 mb-4">
          <Avatar className="w-20 h-20">
            <AvatarFallback className="text-2xl">
              {profile.username[0].toUpperCase()}
            </AvatarFallback>
          </Avatar>
          <div>
            <h1 className="text-2xl font-bold">{profile.username}</h1>
            <p className="text-muted-foreground">@{profile.username}</p>
            {profile.bio && <p className="mt-2">{profile.bio}</p>}
          </div>
        </div>
      </div>

      <Tabs defaultValue="favorites">
        <TabsList>
          <TabsTrigger value="favorites">Favorites</TabsTrigger>
          <TabsTrigger value="current">Current</TabsTrigger>
        </TabsList>
        <TabsContent value="favorites" className="mt-6">
          <AlbumGrid 
            albums={favorites} 
            onAlbumClick={(id) => navigate(`/album/${id}`)}
          />
        </TabsContent>
        <TabsContent value="current" className="mt-6">
          <AlbumGrid 
            albums={current} 
            onAlbumClick={(id) => navigate(`/album/${id}`)}
          />
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default Profile;
