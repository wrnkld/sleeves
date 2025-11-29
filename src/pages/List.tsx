import { useParams, useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import AlbumGrid from "@/components/AlbumGrid";

interface List {
  id: string;
  title: string;
  description?: string;
  user_id: string;
}

interface Album {
  id: string;
  album_title: string;
  artist_name: string;
  year?: number;
  artwork_url?: string;
}

const List = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [list, setList] = useState<List | null>(null);
  const [albums, setAlbums] = useState<Album[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadList();
  }, [id]);

  const loadList = async () => {
    try {
      // Load list
      const { data: listData, error: listError } = await supabase
        .from("lists")
        .select("*")
        .eq("id", id)
        .single();

      if (listError) throw listError;
      setList(listData);

      // Load list items with albums
      const { data: itemsData, error: itemsError } = await supabase
        .from("list_items")
        .select("albums(*)")
        .eq("list_id", id);

      if (!itemsError && itemsData) {
        setAlbums(itemsData.map((item: any) => item.albums).filter(Boolean));
      }
    } catch (error) {
      console.error("Error loading list:", error);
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

  if (!list) {
    return (
      <div className="p-8">
        <p>List not found</p>
      </div>
    );
  }

  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="text-2xl font-bold mb-2">{list.title}</h1>
        {list.description && (
          <p className="text-muted-foreground">{list.description}</p>
        )}
      </div>

      <AlbumGrid 
        albums={albums}
        onAlbumClick={(albumId) => navigate(`/album/${albumId}`)}
      />
    </div>
  );
};

export default List;
