import * as React from "react";
import { cn } from "@/lib/utils";

interface PillTabsContextValue {
  value: string;
  onValueChange: (value: string) => void;
}

const PillTabsContext = React.createContext<PillTabsContextValue | undefined>(undefined);

function usePillTabs() {
  const context = React.useContext(PillTabsContext);
  if (!context) {
    throw new Error("PillTabs components must be used within a PillTabs");
  }
  return context;
}

interface PillTabsProps {
  value: string;
  onValueChange: (value: string) => void;
  children: React.ReactNode;
  className?: string;
}

const PillTabs = ({ value, onValueChange, children, className }: PillTabsProps) => {
  return (
    <PillTabsContext.Provider value={{ value, onValueChange }}>
      <div className={cn("flex flex-col", className)}>{children}</div>
    </PillTabsContext.Provider>
  );
};

interface PillTabsListProps {
  children: React.ReactNode;
  className?: string;
}

const PillTabsList = ({ children, className }: PillTabsListProps) => {
  return (
    <nav
      className={cn(
        "inline-flex h-10 items-center justify-center rounded-full bg-muted p-1",
        className
      )}
    >
      {children}
    </nav>
  );
};

interface PillTabsTriggerProps {
  value: string;
  children: React.ReactNode;
  className?: string;
  /** For standalone usage without PillTabs context (e.g., URL-based navigation) */
  isActive?: boolean;
  onClick?: () => void;
}

const PillTabsTrigger = ({ value, children, className, isActive: isActiveProp, onClick }: PillTabsTriggerProps) => {
  const context = React.useContext(PillTabsContext);
  
  // If used standalone (without PillTabs context), use isActive prop
  const isActive = context ? context.value === value : isActiveProp;
  
  const handleClick = () => {
    if (onClick) {
      onClick();
    } else if (context) {
      context.onValueChange(value);
    }
  };

  return (
    <button
      type="button"
      role="tab"
      aria-selected={isActive}
      onClick={handleClick}
      className={cn(
        "inline-flex items-center justify-center whitespace-nowrap rounded-full px-3 py-1.5 text-sm font-medium transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
        isActive
          ? "bg-background text-foreground shadow-sm"
          : "text-muted-foreground hover:text-foreground",
        className
      )}
    >
      {children}
    </button>
  );
};

interface PillTabsContentProps {
  value: string;
  children: React.ReactNode;
  className?: string;
}

const PillTabsContent = ({ value, children, className }: PillTabsContentProps) => {
  const { value: selectedValue } = usePillTabs();

  if (selectedValue !== value) {
    return null;
  }

  return (
    <div role="tabpanel" className={cn("mt-6", className)}>
      {children}
    </div>
  );
};

export { PillTabs, PillTabsList, PillTabsTrigger, PillTabsContent };
