import { useNavigate } from "react-router-dom";
import PersonCard from "./PersonCard";

interface Person {
  id: string;
  username: string;
  first_name: string | null;
  last_name: string | null;
  avatar_url: string | null;
}

interface PeopleGridProps {
  people: Person[];
  emptyMessage?: string;
  /** Current user ID - if provided, shows follow button on hover */
  currentUserId?: string | null;
  /** Called when follow state changes */
  onFollowChange?: () => void;
}

/**
 * Grid component for displaying users (avatar + username + real name).
 * Used for Current and Favorite tabs on album pages, search results, and feed.
 */
const PeopleGrid = ({
  people,
  emptyMessage = "No one yet",
  currentUserId,
  onFollowChange,
}: PeopleGridProps) => {
  const navigate = useNavigate();

  if (people.length === 0) {
    return (
      <div className="py-8 text-center text-muted-foreground">{emptyMessage}</div>
    );
  }

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
      {people.map((person) => (
        <PersonCard
          key={person.id}
          id={person.id}
          username={person.username}
          firstName={person.first_name}
          lastName={person.last_name}
          avatarUrl={person.avatar_url}
          href={`/u/${person.username}`}
          onClick={() => navigate(`/u/${person.username}`)}
          currentUserId={currentUserId}
          onFollowChange={onFollowChange}
        />
      ))}
    </div>
  );
};

export default PeopleGrid;
