import { useParams, useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import AlbumGrid from "@/components/AlbumGrid";
import FullScreenLoader from "@/components/FullScreenLoader";
import { useStableLoading } from "@/hooks/useStableLoading";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";

interface Label {
  id: string;
  name: string;
  slug: string;
}

interface Album {
  id: string;
  album_title: string;
  artist_name: string;
  year?: number;
  artwork_url?: string;
  slug: string;
}

const Label = () => {
  const { slug } = useParams();
  const navigate = useNavigate();
  const [label, setLabel] = useState<Label | null>(null);
  const [albums, setAlbums] = useState<Album[]>([]);
  const [loading, setLoading] = useState(true);
  const showLoader = useStableLoading(loading);

  useDocumentTitle(label?.name || null);

  useEffect(() => {
    loadLabel();
  }, [slug]);

  const loadLabel = async () => {
    try {
      // Load label by slug
      const { data: labelData, error: labelError } = await supabase
        .from("labels")
        .select("*")
        .eq("slug", slug)
        .single();

      if (labelError) throw labelError;
      setLabel(labelData);

      // Load albums with this label
      const { data: albumsData, error: albumsError } = await supabase
        .from("albums")
        .select("*")
        .eq("record_label", labelData.name)
        .order("year", { ascending: false });

      if (!albumsError && albumsData) {
        setAlbums(albumsData);
      }
    } catch (error) {
      console.error("Error loading label:", error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return showLoader ? <FullScreenLoader /> : <div className="py-4" aria-busy="true" />;
  }

  if (!label) {
    return (
      <div className="py-8 text-center text-muted-foreground">Label not found</div>
    );
  }

  return (
    <div className="py-6">
      <div className="mb-6">
        <p className="text-sm text-muted-foreground mb-1">Record Label</p>
        <h1 className="text-2xl font-bold">{label.name}</h1>
        <p className="text-sm text-muted-foreground mt-1">
          {albums.length} {albums.length === 1 ? "album" : "albums"}
        </p>
      </div>

      <AlbumGrid
        albums={albums}
        emptyMessage="No albums from this label yet. Albums will appear here as users explore them."
      />
    </div>
  );
};

export default Label;
