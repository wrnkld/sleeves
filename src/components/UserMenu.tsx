import { Link } from "react-router-dom";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { getAvatarColor } from "@/lib/avatar-utils";

interface UserMenuProps {
  username: string;
  avatarUrl?: string;
  email?: string;
  userId?: string;
}

const UserMenu = ({ username, avatarUrl, email, userId }: UserMenuProps) => {
  const initial = username?.[0]?.toUpperCase() || email?.[0]?.toUpperCase() || "U";

  return (
    <Link
      to={`/u/${username}`}
      className="focus:outline-none hover:opacity-80 transition-opacity"
    >
      <Avatar className="w-8 h-8">
        {avatarUrl && <AvatarImage src={avatarUrl} alt={username} />}
        <AvatarFallback className={`text-xs text-white ${getAvatarColor(userId || username || email || "user")}`}>
          {initial}
        </AvatarFallback>
      </Avatar>
    </Link>
  );
};

export default UserMenu;
