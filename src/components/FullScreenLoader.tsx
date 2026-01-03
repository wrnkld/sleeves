import React from "react";

type FullScreenLoaderProps = {
  label?: string;
  className?: string;
};

/**
 * Shared page loader used across authenticated pages.
 *
 * Intentionally NOT full-screen/fixed: it renders in the same spot inside Layout's <main>
 * so you don't see the text jump between different vertical positions.
 */
const FullScreenLoader = ({ label = "Loading...", className }: FullScreenLoaderProps) => {
  return (
    <div className={["p-8", className].filter(Boolean).join(" ")}
      role="status"
      aria-live="polite"
      aria-busy="true"
    >
      <div className="py-8 text-center text-muted-foreground">{label}</div>
    </div>
  );
};

export default FullScreenLoader;
