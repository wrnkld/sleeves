import { Link } from "react-router-dom";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

interface UserMenuProps {
  username: string;
  avatarUrl?: string;
  email?: string;
}

const UserMenu = ({ username, avatarUrl, email }: UserMenuProps) => {
  return (
    <Link 
      to={`/u/${username}`} 
      className="focus:outline-none hover:opacity-80 transition-opacity"
    >
      <Avatar className="w-8 h-8">
        {avatarUrl && <AvatarImage src={avatarUrl} />}
        <AvatarFallback className="text-xs">
          {username?.[0]?.toUpperCase() || email?.[0]?.toUpperCase() || "U"}
        </AvatarFallback>
      </Avatar>
    </Link>
  );
};

export default UserMenu;
