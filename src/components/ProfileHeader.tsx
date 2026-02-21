import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import ProfileTabsList from "@/components/ProfileTabsList";
import FollowButton from "@/components/FollowButton";
import { SlidersHorizontal, LogOut } from "lucide-react";
import { getAvatarColor } from "@/lib/avatar-utils";

interface Profile {
  id: string;
  username: string;
  bio?: string;
  avatar_url?: string;
  first_name?: string | null;
  last_name?: string | null;
}

interface ProfileHeaderProps {
  profile: Profile;
  currentUserId: string | null;
  followerCount: number;
  followingCount: number;
  isFollowing: boolean;
  onEditProfile: () => void;
  onSignOut: () => void;
  onFollowersClick: () => void;
  onFollowingClick: () => void;
  onFollowChange: () => void;
}

const ProfileHeader = ({
  profile,
  currentUserId,
  followerCount,
  followingCount,
  isFollowing,
  onEditProfile,
  onSignOut,
  onFollowersClick,
  onFollowingClick,
  onFollowChange,
}: ProfileHeaderProps) => {
  const realName = [profile.first_name, profile.last_name].filter(Boolean).join(" ");

  return (
    <>
      <div className="mb-8">
        <div className="flex flex-col items-center text-center lg:grid lg:grid-cols-[1fr_auto_1fr] lg:items-start lg:text-left lg:gap-6 mb-4">
          <div className="flex flex-col items-center lg:flex-row lg:items-start gap-4 lg:justify-self-start">
            <Avatar className="w-24 h-24 lg:w-20 lg:h-20">
              {profile.avatar_url && <AvatarImage src={profile.avatar_url} />}
              <AvatarFallback className={`text-2xl text-white ${getAvatarColor(profile.id)}`}>
                {profile.username[0].toUpperCase()}
              </AvatarFallback>
            </Avatar>
            <div>
              <h1 className="text-2xl font-bold mb-2">
                {realName ? (
                  <TooltipProvider>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <span className="cursor-default">{profile.username}</span>
                      </TooltipTrigger>
                      <TooltipContent>
                        <p>{realName}</p>
                      </TooltipContent>
                    </Tooltip>
                  </TooltipProvider>
                ) : (
                  profile.username
                )}
              </h1>
              <div className="flex gap-4 text-sm text-muted-foreground justify-center lg:justify-start">
                <button
                  onClick={onFollowersClick}
                  className="hover:text-foreground transition-colors"
                >
                  <strong className="font-semibold text-foreground">{followerCount}</strong> followers
                </button>
                <button
                  onClick={onFollowingClick}
                  className="hover:text-foreground transition-colors"
                >
                  <strong className="font-semibold text-foreground">{followingCount}</strong> following
                </button>
              </div>
              {profile.bio && <p className="mt-2">{profile.bio}</p>}
            </div>
          </div>

          {/* Desktop tabs: centered in the header row */}
          <div className="hidden lg:flex lg:justify-self-center lg:self-start">
            <ProfileTabsList />
          </div>

          {/* Action buttons (right side on desktop) */}
          <div className="mt-4 lg:mt-0 flex flex-col items-center lg:items-end gap-4 lg:justify-self-end">
            {currentUserId === profile.id ? (
              <div className="flex gap-2">
                <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button variant="outline" size="icon" onClick={onEditProfile} className="h-9 w-9">
                        <SlidersHorizontal className="w-4 h-4" />
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent>
                      <p>Edit profile</p>
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
                <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button variant="outline" size="icon" onClick={onSignOut} className="h-9 w-9">
                        <LogOut className="h-4 w-4" />
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent>
                      <p>Sign out</p>
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
              </div>
            ) : currentUserId && (
              <FollowButton
                profileUserId={profile.id}
                currentUserId={currentUserId}
                initialIsFollowing={isFollowing}
                onFollowChange={onFollowChange}
              />
            )}
          </div>
        </div>
      </div>

      {/* Mobile tabs: below header */}
      <div className="flex justify-center mb-6 lg:hidden">
        <ProfileTabsList />
      </div>
    </>
  );
};

export default ProfileHeader;
