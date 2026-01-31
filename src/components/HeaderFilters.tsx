import { Link, useLocation } from "react-router-dom";
import { cn } from "@/lib/utils";

const filters = [
  { label: "All", href: "/feed" },
  { label: "Feed", href: "/feed?tab=currents" },
  { label: "Featured", href: "/feed?tab=featured" },
];

const HeaderFilters = () => {
  const location = useLocation();
  const currentPath = location.pathname + location.search;

  return (
    <nav className="flex items-center gap-4">
      {filters.map((filter) => {
        const isActive = currentPath === filter.href || 
          (filter.href === "/feed" && location.pathname === "/feed" && !location.search);
        
        return (
          <Link
            key={filter.label}
            to={filter.href}
            className={cn(
              "text-sm transition-colors",
              isActive 
                ? "text-foreground" 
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
