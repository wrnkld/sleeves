// Avatar fallback colors - deterministic based on user id
const AVATAR_COLORS = [
  "bg-rose-500",
  "bg-amber-500", 
  "bg-emerald-500",
  "bg-sky-500",
  "bg-violet-500",
  "bg-fuchsia-500",
];

/**
 * Get a deterministic avatar background color based on user ID.
 * Uses a simple hash to ensure the same user always gets the same color.
 */
export const getAvatarColor = (id: string): string => {
  let hash = 0;
  for (let i = 0; i < id.length; i++) {
    hash = ((hash << 5) - hash) + id.charCodeAt(i);
    hash = hash & hash;
  }
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
};
