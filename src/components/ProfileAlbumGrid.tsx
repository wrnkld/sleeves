import ProfileAlbumTile from "./ProfileAlbumTile";

interface Album {
  id: string;
  album_title: string;
  artist_name: string;
  year?: number;
  artwork_url?: string;
  slug?: string;
}

interface ProfileAlbumGridProps {
  albums: Album[];
  emptyMessage?: string;
}

const ProfileAlbumGrid = ({
  albums,
  emptyMessage = "No albums found",
}: ProfileAlbumGridProps) => {
  if (albums.length === 0) {
    return (
      <div className="text-center text-muted-foreground py-8">
        {emptyMessage}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
      {albums.filter(a => a.slug).map((album) => (
        <ProfileAlbumTile
          key={album.id}
          albumId={album.id}
          albumTitle={album.album_title}
          artistName={album.artist_name}
          year={album.year}
          artworkUrl={album.artwork_url}
          slug={album.slug!}
        />
      ))}
    </div>
  );
};

export default ProfileAlbumGrid;
