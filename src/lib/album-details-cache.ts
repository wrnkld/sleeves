/**
 * Lightweight cache for Apple Music album details (tracks + editorial notes).
 *
 * Goals:
 * - Avoid re-fetching tracks on every album page visit
 * - Keep logic out of the already-large hooks
 *
 * This is a best-effort cache:
 * - In-memory (fast within a session)
 * - localStorage (fast across reloads)
 */

export type CachedAlbumDetails = {
  artworkUrl?: string;
  editorialNotes?: string;
  recordLabel?: string | null;
  appleMusicUrl?: string | null;
  contentRating?: string | null;
  tracks: {
    id: string;
    name: string;
    durationMs: number;
    trackNumber: number;
    previewUrl: string | null;
  }[];
};

type CacheEntry = {
  value: CachedAlbumDetails;
  expiresAt: number;
};

const STORAGE_PREFIX = "am_album_details:";
const memoryCache = new Map<string, CacheEntry>();

function now() {
  return Date.now();
}

function isValidEntry(entry: any): entry is CacheEntry {
  return (
    entry &&
    typeof entry === "object" &&
    typeof entry.expiresAt === "number" &&
    entry.value &&
    typeof entry.value === "object" &&
    Array.isArray(entry.value.tracks)
  );
}

export function getCachedAlbumDetails(appleId: string): CachedAlbumDetails | null {
  if (!appleId) return null;

  const mem = memoryCache.get(appleId);
  if (mem) {
    if (mem.expiresAt > now()) return mem.value;
    memoryCache.delete(appleId);
  }

  try {
    const raw = localStorage.getItem(`${STORAGE_PREFIX}${appleId}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!isValidEntry(parsed)) return null;
    if (parsed.expiresAt <= now()) {
      localStorage.removeItem(`${STORAGE_PREFIX}${appleId}`);
      return null;
    }
    memoryCache.set(appleId, parsed);
    return parsed.value;
  } catch {
    return null;
  }
}

export function setCachedAlbumDetails(
  appleId: string,
  details: CachedAlbumDetails,
  ttlMs: number
) {
  if (!appleId) return;

  const entry: CacheEntry = {
    value: details,
    expiresAt: now() + ttlMs,
  };

  memoryCache.set(appleId, entry);
  try {
    localStorage.setItem(`${STORAGE_PREFIX}${appleId}`, JSON.stringify(entry));
  } catch {
    // Ignore quota / storage errors.
  }
}
