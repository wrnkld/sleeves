import { cn } from "@/lib/utils";

interface SkeletonShimmerProps {
  className?: string;
}

/**
 * Enhanced skeleton with shimmer animation effect.
 * Use for loading placeholders that feel more alive.
 */
export const SkeletonShimmer = ({ className }: SkeletonShimmerProps) => {
  return (
    <div
      className={cn(
        "rounded-lg bg-muted shimmer",
        className
      )}
    />
  );
};

/**
 * Album tile skeleton with shimmer effect.
 */
export const AlbumTileSkeleton = ({ className }: SkeletonShimmerProps) => {
  return (
    <div className={cn("animate-fade-in-up", className)}>
      {/* Tile surface */}
      <div className="aspect-square bg-tile-surface p-8 sm:p-10 md:p-12 lg:p-14">
        <div className="aspect-square w-full shimmer rounded-none" />
      </div>
      {/* Metadata */}
      <div className="pt-3 pb-4 px-1 space-y-2">
        <div className="h-4 w-24 shimmer rounded" />
        <div className="h-4 w-32 shimmer rounded" />
      </div>
    </div>
  );
};

/**
 * Grid of album tile skeletons for loading states.
 */
export const AlbumGridSkeleton = ({ count = 8 }: { count?: number }) => {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
      {Array.from({ length: count }).map((_, i) => (
        <AlbumTileSkeleton 
          key={i} 
          className={`stagger-${(i % 8) + 1}`}
        />
      ))}
    </div>
  );
};

export default SkeletonShimmer;
