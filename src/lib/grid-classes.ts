/**
 * Shared responsive grid column classes used by ALL content grids
 * (albums, lists, artists, people, feed items).
 *
 * Breakpoint strategy:
 *   xs  → 1 col
 *   sm  → 2 cols
 *   lg  → 3 cols   (was 4 — gives bigger tiles on typical laptops)
 *   xl  → 4 cols
 *   1920px+ → 5 cols
 *   2560px+ → 6 cols
 */
export const GRID_CLASSES =
  "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 min-[1920px]:grid-cols-5 min-[2560px]:grid-cols-6 gap-6";
