import { useNavigate } from "react-router-dom";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Heart, Headphones, ListPlus } from "lucide-react";
import { getAvatarColor } from "@/lib/avatar-utils";

interface User {
  id: string;
  username: string;
  avatar_url: string | null;
}

interface ListItem {
  id: string;
  title: string;
  slug: string;
  profiles: {
    username: string;
    avatar_url: string | null;
  };
  user_id: string;
}

interface AlbumActivityFeedProps {
  currentUsers: User[];
  favoriteUsers: User[];
  lists: ListItem[];
  currentUserId?: string | null;
}

type ActivityItem = 
  | { type: "current"; user: User }
  | { type: "favorite"; user: User }
  | { type: "list"; list: ListItem };

/**
 * Unified activity feed showing users who have added album to currents/favorites
 * and lists containing this album.
 */
const AlbumActivityFeed = ({
  currentUsers,
  favoriteUsers,
  lists,
  currentUserId,
}: AlbumActivityFeedProps) => {
  const navigate = useNavigate();

  // Combine all activity into a single feed
  const activities: ActivityItem[] = [
    ...currentUsers.map((user) => ({ type: "current" as const, user })),
    ...favoriteUsers.map((user) => ({ type: "favorite" as const, user })),
    ...lists.map((list) => ({ type: "list" as const, list })),
  ];

  if (activities.length === 0) {
    return (
      <p className="text-sm text-muted-foreground text-center py-4">
        No activity yet
      </p>
    );
  }

  const handleUserClick = (username: string) => {
    navigate(`/u/${username}`);
  };

  const handleListClick = (listSlug: string) => {
    navigate(`/list/${listSlug}`);
  };

  return (
    <div className="space-y-0">
      {activities.map((activity, index) => {
        if (activity.type === "current" || activity.type === "favorite") {
          const { user } = activity;
          const isCurrentUser = user.id === currentUserId;
          const actionText = activity.type === "current" ? "added to Currents" : "added to Favorites";
          const Icon = activity.type === "current" ? Headphones : Heart;

          return (
            <div
              key={`${activity.type}-${user.id}`}
              className="flex items-center gap-3 py-3 border-b border-border last:border-b-0"
            >
              <button
                onClick={() => handleUserClick(user.username)}
                className="flex-shrink-0 hover:opacity-80 transition-opacity"
              >
                <Avatar className="w-8 h-8">
                  {user.avatar_url && <AvatarImage src={user.avatar_url} />}
                  <AvatarFallback className={`text-xs text-white ${getAvatarColor(user.id)}`}>
                    {user.username[0].toUpperCase()}
                  </AvatarFallback>
                </Avatar>
              </button>
              <div className="flex-1 min-w-0">
                <button
                  onClick={() => handleUserClick(user.username)}
                  className="text-sm font-medium hover:underline"
                >
                  {isCurrentUser ? "You" : user.username}
                </button>
                <span className="text-sm text-muted-foreground"> {actionText}</span>
              </div>
              <Icon className="w-4 h-4 text-muted-foreground flex-shrink-0" />
            </div>
          );
        } else {
          const { list } = activity;
          const isCurrentUser = list.user_id === currentUserId;

          return (
            <div
              key={`list-${list.id}`}
              className="flex items-center gap-3 py-3 border-b border-border last:border-b-0"
            >
              <button
                onClick={() => handleUserClick(list.profiles.username)}
                className="flex-shrink-0 hover:opacity-80 transition-opacity"
              >
                <Avatar className="w-8 h-8">
                  {list.profiles.avatar_url && <AvatarImage src={list.profiles.avatar_url} />}
                  <AvatarFallback className={`text-xs text-white ${getAvatarColor(list.user_id)}`}>
                    {list.profiles.username[0].toUpperCase()}
                  </AvatarFallback>
                </Avatar>
              </button>
              <div className="flex-1 min-w-0">
                <button
                  onClick={() => handleUserClick(list.profiles.username)}
                  className="text-sm font-medium hover:underline"
                >
                  {isCurrentUser ? "You" : list.profiles.username}
                </button>
                <span className="text-sm text-muted-foreground"> added to </span>
                <button
                  onClick={() => handleListClick(list.slug)}
                  className="text-sm font-medium hover:underline"
                >
                  {list.title}
                </button>
              </div>
              <ListPlus className="w-4 h-4 text-muted-foreground flex-shrink-0" />
            </div>
          );
        }
      })}
    </div>
  );
};

export default AlbumActivityFeed;
