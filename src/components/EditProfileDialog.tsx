import { useState } from "react";
import { useTheme } from "next-themes";
import { supabase } from "@/integrations/supabase/client";
import { usernameSchema, profileNameSchema, validateInput, isValidationError } from "@/lib/validation";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { Sun, Moon, Monitor } from "lucide-react";
import { toast } from "sonner";

interface Profile {
  id: string;
  username: string;
  bio?: string;
  avatar_url?: string;
  first_name?: string | null;
  last_name?: string | null;
}

interface EditProfileDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  profile: Profile;
  currentUserId: string;
  onProfileUpdated: (updated: Profile) => void;
  onDeleteAccount: () => Promise<void>;
  isDeleting: boolean;
}

const EditProfileDialog = ({
  open,
  onOpenChange,
  profile,
  currentUserId,
  onProfileUpdated,
  onDeleteAccount,
  isDeleting,
}: EditProfileDialogProps) => {
  const { theme, setTheme } = useTheme();
  const [editedUsername, setEditedUsername] = useState(profile.username);
  const [editedFirstName, setEditedFirstName] = useState(profile.first_name || "");
  const [editedLastName, setEditedLastName] = useState(profile.last_name || "");
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [removeAvatar, setRemoveAvatar] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  // Reset form state when dialog opens
  const handleOpenChange = (nextOpen: boolean) => {
    if (nextOpen) {
      setEditedUsername(profile.username);
      setEditedFirstName(profile.first_name || "");
      setEditedLastName(profile.last_name || "");
      setAvatarFile(null);
      setRemoveAvatar(false);
    }
    if (!nextOpen) {
      setShowDeleteConfirm(false);
    }
    onOpenChange(nextOpen);
  };

  const handleSaveProfile = async () => {
    const usernameResult = validateInput(usernameSchema, editedUsername);
    if (isValidationError(usernameResult)) {
      toast.error(usernameResult.error);
      return;
    }

    const firstNameResult = validateInput(profileNameSchema, editedFirstName);
    if (isValidationError(firstNameResult)) {
      toast.error(firstNameResult.error);
      return;
    }

    const lastNameResult = validateInput(profileNameSchema, editedLastName);
    if (isValidationError(lastNameResult)) {
      toast.error(lastNameResult.error);
      return;
    }

    setIsSaving(true);
    try {
      let avatarUrl: string | null | undefined = profile.avatar_url;

      if (removeAvatar) {
        avatarUrl = null;
      } else if (avatarFile) {
        const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'];
        if (!allowedTypes.includes(avatarFile.type)) {
          toast.error("Please upload a valid image file (JPEG, PNG, GIF, or WebP)");
          setIsSaving(false);
          return;
        }

        const maxSize = 5 * 1024 * 1024;
        if (avatarFile.size > maxSize) {
          toast.error("Image size must be less than 5MB");
          setIsSaving(false);
          return;
        }

        const fileNameParts = avatarFile.name.split('.');
        const fileExt = fileNameParts.length > 1
          ? fileNameParts[fileNameParts.length - 1].toLowerCase()
          : 'jpg';
        const sanitizedExt = fileExt.replace(/[^a-z0-9]/g, '') || 'jpg';
        const timestamp = Date.now();
        const fileName = `${currentUserId}/${timestamp}.${sanitizedExt}`;

        const { error: uploadError } = await supabase.storage
          .from('avatars')
          .upload(fileName, avatarFile, { upsert: true });

        if (uploadError) throw uploadError;

        const { data: { publicUrl } } = supabase.storage
          .from('avatars')
          .getPublicUrl(fileName);

        if (!publicUrl) throw new Error("Failed to get public URL for uploaded image");
        avatarUrl = publicUrl;
      }

      const { error } = await supabase
        .from('profiles')
        .update({
          username: usernameResult.data,
          first_name: firstNameResult.data,
          last_name: lastNameResult.data,
          avatar_url: avatarUrl,
        })
        .eq('id', currentUserId);

      if (error) throw error;

      onProfileUpdated({
        ...profile,
        username: usernameResult.data,
        first_name: firstNameResult.data,
        last_name: lastNameResult.data,
        avatar_url: avatarUrl,
      });

      toast.success("Profile updated");
      onOpenChange(false);
    } catch (error) {
      console.error("Error updating profile:", error);
      toast.error("Failed to update profile");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-md overflow-y-auto max-h-[90vh]">
        {showDeleteConfirm ? (
          <>
            <DialogHeader>
              <DialogTitle>Delete account</DialogTitle>
              <DialogDescription>
                This action cannot be undone. This will permanently delete your account and remove all of your data including reviews, lists, and favorites.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter className="flex-row justify-start">
              <Button size="sm" onClick={onDeleteAccount} disabled={isDeleting}>
                {isDeleting ? "Deleting..." : "Delete"}
              </Button>
              <Button size="sm" variant="outline" onClick={() => setShowDeleteConfirm(false)}>
                Cancel
              </Button>
            </DialogFooter>
          </>
        ) : (
          <>
            <DialogHeader>
              <DialogTitle>Edit profile</DialogTitle>
            </DialogHeader>

            <div className="mt-6 space-y-6">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="first-name">First name</Label>
                  <Input
                    id="first-name"
                    value={editedFirstName}
                    onChange={(e) => setEditedFirstName(e.target.value)}
                    placeholder="First name"
                    className="mt-2"
                  />
                </div>
                <div>
                  <Label htmlFor="last-name">Last name</Label>
                  <Input
                    id="last-name"
                    value={editedLastName}
                    onChange={(e) => setEditedLastName(e.target.value)}
                    placeholder="Last name"
                    className="mt-2"
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="username">Username</Label>
                <Input
                  id="username"
                  value={editedUsername}
                  onChange={(e) => setEditedUsername(e.target.value)}
                  placeholder="Username"
                  className="mt-2"
                />
              </div>

              <div>
                <Label htmlFor="avatar">Avatar</Label>
                {removeAvatar ? (
                  <div className="mt-2 flex items-center gap-2">
                    <span className="text-sm text-muted-foreground">Avatar will be removed on save</span>
                    <Button type="button" variant="outline" size="sm" onClick={() => setRemoveAvatar(false)}>
                      Undo
                    </Button>
                  </div>
                ) : (
                  <div className="mt-2 flex items-center gap-2">
                    <Input
                      id="avatar"
                      type="file"
                      accept="image/*"
                      onChange={(e) => setAvatarFile(e.target.files?.[0] || null)}
                      className="flex-1"
                    />
                    {(profile.avatar_url || avatarFile) && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => { setRemoveAvatar(true); setAvatarFile(null); }}
                      >
                        Remove
                      </Button>
                    )}
                  </div>
                )}
              </div>

              <div>
                <Label>Appearance</Label>
                <div className="mt-2">
                  <TooltipProvider>
                    <div className="inline-flex h-10 items-center justify-center rounded-full bg-muted p-1">
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <button
                            type="button"
                            onClick={() => setTheme("light")}
                            className={cn(
                              "inline-flex items-center justify-center rounded-full p-2 transition-all",
                              theme === "light"
                                ? "bg-background text-foreground shadow-sm"
                                : "text-muted-foreground hover:text-foreground"
                            )}
                          >
                            <Sun className="h-4 w-4" />
                          </button>
                        </TooltipTrigger>
                        <TooltipContent>Light</TooltipContent>
                      </Tooltip>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <button
                            type="button"
                            onClick={() => setTheme("dark")}
                            className={cn(
                              "inline-flex items-center justify-center rounded-full p-2 transition-all",
                              theme === "dark"
                                ? "bg-background text-foreground shadow-sm"
                                : "text-muted-foreground hover:text-foreground"
                            )}
                          >
                            <Moon className="h-4 w-4" />
                          </button>
                        </TooltipTrigger>
                        <TooltipContent>Dark</TooltipContent>
                      </Tooltip>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <button
                            type="button"
                            onClick={() => setTheme("system")}
                            className={cn(
                              "inline-flex items-center justify-center rounded-full p-2 transition-all",
                              theme === "system"
                                ? "bg-background text-foreground shadow-sm"
                                : "text-muted-foreground hover:text-foreground"
                            )}
                          >
                            <Monitor className="h-4 w-4" />
                          </button>
                        </TooltipTrigger>
                        <TooltipContent>System</TooltipContent>
                      </Tooltip>
                    </div>
                  </TooltipProvider>
                </div>
              </div>

              <div className="flex justify-between w-full">
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    onClick={handleSaveProfile}
                    disabled={isSaving || !editedUsername.trim()}
                  >
                    {isSaving ? "Saving..." : "Save"}
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => onOpenChange(false)}>
                    Cancel
                  </Button>
                </div>
                <Button size="sm" variant="outline" onClick={() => setShowDeleteConfirm(true)}>
                  Delete account
                </Button>
              </div>
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default EditProfileDialog;
