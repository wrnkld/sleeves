import { Link, useLocation } from "react-router-dom";
import { cn } from "@/lib/utils";

const filters = [
  { label: "Feed", href: "/feed" },
  { label: "Featured", href: "/feed?tab=featured" },
];

const HeaderFilters = () => {
  const location = useLocation();
  const currentPath = location.pathname + location.search;

  const getIsActive = (filter: typeof filters[0]) => {
    if (filter.href === "/feed") {
      // Feed is active when on /feed with no tab param or tab=currents
      return location.pathname === "/feed" && 
        (!location.search || location.search === "?tab=currents");
    }
    return currentPath === filter.href;
  };

  return (
    <nav className="inline-flex h-10 items-center justify-center rounded-lg bg-muted p-1 gap-1">
      {filters.map((filter) => {
        const isActive = getIsActive(filter);
        
        return (
          <Link
            key={filter.label}
            to={filter.href}
            className={cn(
              "inline-flex items-center justify-center whitespace-nowrap rounded-md px-3 py-1.5 text-sm font-medium transition-all",
              isActive 
                ? "bg-background text-foreground shadow-sm" 
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            {filter.label}
          </Link>
        );
      })}
    </nav>
  );
};

export default HeaderFilters;
