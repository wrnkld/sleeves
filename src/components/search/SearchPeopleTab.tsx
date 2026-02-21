import PeopleGrid from "@/components/PeopleGrid";
import FullScreenLoader from "@/components/FullScreenLoader";

interface PersonResult {
  id: string;
  username: string;
  first_name: string | null;
  last_name: string | null;
  avatar_url: string | null;
}

interface Props {
  loading: boolean;
  showSearchLoader: boolean;
  peopleResults: PersonResult[];
  currentUserId: string | null;
}

export default function SearchPeopleTab({ loading, showSearchLoader, peopleResults, currentUserId }: Props) {
  if (loading) {
    return showSearchLoader ? <FullScreenLoader /> : <div className="py-4" aria-busy="true" />;
  }

  return (
    <PeopleGrid
      people={peopleResults}
      emptyMessage="No people found"
      currentUserId={currentUserId}
    />
  );
}
