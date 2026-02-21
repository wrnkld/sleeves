import ListGrid from "@/components/ListGrid";
import FullScreenLoader from "@/components/FullScreenLoader";

interface ListResult {
  id: string;
  title: string;
  profiles: { username: string };
  artwork_url?: string | null;
  album_count?: number;
}

interface Props {
  loading: boolean;
  showSearchLoader: boolean;
  listResults: ListResult[];
  onListClick: (listId: string, e: React.MouseEvent) => void;
}

export default function SearchListsTab({ loading, showSearchLoader, listResults, onListClick }: Props) {
  if (loading) {
    return showSearchLoader ? <FullScreenLoader /> : <div className="py-4" aria-busy="true" />;
  }

  return (
    <ListGrid
      lists={listResults}
      showOwner
      onListClick={onListClick}
      emptyMessage="No lists found"
    />
  );
}
