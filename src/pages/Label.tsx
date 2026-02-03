import { useParams } from "react-router-dom";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import AlbumGrid from "@/components/AlbumGrid";
import FullScreenLoader from "@/components/FullScreenLoader";
import { useStableLoading } from "@/hooks/useStableLoading";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import { Loader2 } from "lucide-react";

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
  apple_music_id?: string;
}

interface AppleMusicAlbum {
  appleId: string;
  albumTitle: string;
  artistName: string;
  year?: number | null;
  artworkUrl?: string;
  recordLabel?: string;
}

const Label = () => {
  const { slug } = useParams();
  const [label, setLabel] = useState<Label | null>(null);
  const [dbAlbums, setDbAlbums] = useState<Album[]>([]);
  const [appleAlbums, setAppleAlbums] = useState<AppleMusicAlbum[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingApple, setLoadingApple] = useState(false);
  const showLoader = useStableLoading(loading);

  useDocumentTitle(label?.name || null);

  useEffect(() => {
    if (!slug) return;
    loadLabel();
  }, [slug]);

  const loadLabel = async () => {
    setLoading(true);
    try {
      // Load label by slug
      const { data: labelData, error: labelError } = await supabase
        .from("labels")
        .select("*")
        .eq("slug", slug)
        .maybeSingle();

      if (labelError) throw labelError;
      if (!labelData) {
        setLabel(null);
        return;
      }
      
      setLabel(labelData);

      // Load albums with this label from database
      const { data: albumsData, error: albumsError } = await supabase
        .from("albums")
        .select("*")
        .eq("record_label", labelData.name)
        .order("year", { ascending: false });

      if (!albumsError && albumsData) {
        setDbAlbums(albumsData);
      }

      // Search Apple Music for more albums from this label
      setLoadingApple(true);
      try {
        const { data: appleData, error: appleError } = await supabase.functions.invoke(
          "apple-music",
          {
            body: { action: "searchByLabel", labelName: labelData.name },
          }
        );

        if (!appleError && appleData?.albums) {
          setAppleAlbums(appleData.albums);
        }
      } catch (err) {
        console.error("Error fetching Apple Music albums:", err);
      } finally {
        setLoadingApple(false);
      }
    } catch (error) {
      console.error("Error loading label:", error);
    } finally {
      setLoading(false);
    }
  };

  // Merge DB albums with Apple Music albums, avoiding duplicates
  const mergedAlbums = (() => {
    const dbAppleIds = new Set(dbAlbums.map((a) => a.apple_music_id).filter(Boolean));
    
    // Convert Apple Music albums to display format (only those not already in DB)
    const newAppleAlbums = appleAlbums
      .filter((a) => !dbAppleIds.has(a.appleId))
      .map((a) => ({
        id: a.appleId, // Use appleId as temporary id
        album_title: a.albumTitle,
        artist_name: a.artistName,
        year: a.year ?? undefined,
        artwork_url: a.artworkUrl,
        slug: "", // Will be generated on click
        apple_music_id: a.appleId,
        isFromApple: true, // Flag to indicate it needs to be saved on click
      }));

    // Return DB albums first (already saved), then Apple Music albums
    return [...dbAlbums, ...newAppleAlbums];
  })();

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
          {mergedAlbums.length} {mergedAlbums.length === 1 ? "album" : "albums"}
          {loadingApple && (
            <span className="inline-flex items-center gap-1 ml-2">
              <Loader2 className="w-3 h-3 animate-spin" />
              <span>searching...</span>
            </span>
          )}
        </p>
      </div>

      <AlbumGrid albums={mergedAlbums} />
    </div>
  );
};

export default Label;
