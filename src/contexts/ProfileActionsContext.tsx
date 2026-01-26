import { createContext, useContext, useState, ReactNode } from "react";

interface ProfileActionsState {
  isOwnProfile: boolean;
  profileUserId: string | null;
  currentUserId: string | null;
  isFollowing: boolean;
  onEditProfile?: () => void;
  onSignOut?: () => void;
  onFollowChange?: () => void;
}

interface ProfileActionsContextValue extends ProfileActionsState {
  setProfileActions: (actions: ProfileActionsState | null) => void;
}

const ProfileActionsContext = createContext<ProfileActionsContextValue | null>(null);

export const ProfileActionsProvider = ({ children }: { children: ReactNode }) => {
  const [actions, setActions] = useState<ProfileActionsState | null>(null);

  return (
    <ProfileActionsContext.Provider
      value={{
        isOwnProfile: actions?.isOwnProfile ?? false,
        profileUserId: actions?.profileUserId ?? null,
        currentUserId: actions?.currentUserId ?? null,
        isFollowing: actions?.isFollowing ?? false,
        onEditProfile: actions?.onEditProfile,
        onSignOut: actions?.onSignOut,
        onFollowChange: actions?.onFollowChange,
        setProfileActions: setActions,
      }}
    >
      {children}
    </ProfileActionsContext.Provider>
  );
};

export const useProfileActions = () => {
  const context = useContext(ProfileActionsContext);
  if (!context) {
    throw new Error("useProfileActions must be used within ProfileActionsProvider");
  }
  return context;
};
