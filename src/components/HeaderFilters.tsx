import { Link, useLocation } from "react-router-dom";
import { cn } from "@/lib/utils";
import { Activity, Star } from "lucide-react";
import { useIsMobile } from "@/hooks/use-mobile";

const filters = [
  { label: "Feed", href: "/feed", icon: Activity },
  { label: "Featured", href: "/feed?tab=featured", icon: Star },
];

const HeaderFilters = () => {
  const location = useLocation();
  const currentPath = location.pathname + location.search;
  const isMobile = useIsMobile();

  const getIsActive = (filter: typeof filters[0]) => {
    if (filter.href === "/feed") {
      // Feed is active when on /feed with no tab param or tab=currents
      return location.pathname === "/feed" && 
        (!location.search || location.search === "?tab=currents");
    }
    return currentPath === filter.href;
  };

  return (
    <nav className="inline-flex h-10 items-center justify-center rounded-full bg-muted p-1 gap-1">
      {filters.map((filter) => {
        const isActive = getIsActive(filter);
        const Icon = filter.icon;
        
        return (
          <Link
            key={filter.label}
            to={filter.href}
            className={cn(
              "inline-flex items-center justify-center whitespace-nowrap rounded-full text-sm font-medium transition-all",
              isMobile ? "p-2" : "px-3 py-1.5",
              isActive 
                ? "bg-background text-foreground shadow-sm" 
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            {isMobile && <Icon className="w-4 h-4" />}
            {!isMobile && filter.label}
          </Link>
        );
      })}
    </nav>
  );
};

export default HeaderFilters;
