import React from "react";

type FullScreenLoaderProps = {
  label?: string;
  className?: string;
};

/**
 * Full-viewport loader used to prevent layout shifts (e.g., auth check -> page fetch).
 */
const FullScreenLoader = ({ label = "Loading...", className }: FullScreenLoaderProps) => {
  return (
    <div
      className={[
        "fixed inset-0 z-[60] bg-background flex items-center justify-center",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
      role="status"
      aria-live="polite"
      aria-busy="true"
    >
      <p className="text-muted-foreground">{label}</p>
    </div>
  );
};

export default FullScreenLoader;
