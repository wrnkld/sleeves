import React from "react";
import { Loader2 } from "lucide-react";

type FullScreenLoaderProps = {
  /** Optional visible label; if omitted we show a spinner only (screen readers still get "Loading"). */
  label?: string;
  className?: string;
};

/**
 * Shared page loader used across authenticated pages.
 *
 * Intentionally NOT full-screen/fixed: it renders in the same spot inside Layout's <main>
 * so you don't see the text jump between different vertical positions.
 */
const FullScreenLoader = ({ label, className }: FullScreenLoaderProps) => {
  return (
    <div
      className={["p-8", className].filter(Boolean).join(" ")}
      role="status"
      aria-live="polite"
      aria-busy="true"
    >
      <div className="py-6">
        <div className="inline-flex items-center gap-2 text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          {label ? <span>{label}</span> : <span className="sr-only">Loading</span>}
        </div>
      </div>
    </div>
  );
};

export default FullScreenLoader;

