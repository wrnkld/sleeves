import { useNavigate } from "react-router-dom";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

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
}

/**
 * Grid component for displaying users (avatar + username + real name).
 * Used for Current and Favorite tabs on album pages.
 */
const PeopleGrid = ({ people, emptyMessage = "No one yet" }: PeopleGridProps) => {
  const navigate = useNavigate();

  if (people.length === 0) {
    return (
      <div className="py-8 text-center text-muted-foreground">{emptyMessage}</div>
    );
  }

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
      {people.map((person) => {
        const realName = [person.first_name, person.last_name].filter(Boolean).join(" ");
        const handlePersonClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
          if (e.metaKey || e.ctrlKey) return;
          e.preventDefault();
          navigate(`/u/${person.username}`);
        };

        return (
          <a
            key={person.id}
            href={`/u/${person.username}`}
            onClick={handlePersonClick}
            className="block py-4 px-3 md:py-16 md:px-10 border border-border -mr-[1px] -mb-[1px] cursor-pointer hover:bg-hover-overlay transition-colors"
          >
            <div className="flex items-center justify-center mb-3">
              <Avatar className="w-8 h-8">
                <AvatarImage src={person.avatar_url || undefined} alt="" />
                <AvatarFallback className="text-sm text-muted-foreground">
                  {person.username[0]?.toUpperCase()}
                </AvatarFallback>
              </Avatar>
            </div>
            <div className="space-y-1 text-center">
              <p className="text-xs md:text-sm text-muted-foreground truncate">{person.username}</p>
              {realName && (
                <p className="text-sm md:text-base font-medium truncate">{realName}</p>
              )}
            </div>
          </a>
        );
      })}
    </div>
  );
};

export default PeopleGrid;
