import { TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import { Headphones, Heart, List } from "lucide-react";

export default function ProfileTabsList({ className }: { className?: string }) {
  return (
    <TabsList className={cn(className)}>
      <TabsTrigger value="currents">
        <Headphones className="w-4 h-4 md:hidden" />
        <span className="hidden md:inline">Currents</span>
      </TabsTrigger>
      <TabsTrigger value="favorites">
        <Heart className="w-4 h-4 md:hidden" />
        <span className="hidden md:inline">Favorites</span>
      </TabsTrigger>
      <TabsTrigger value="lists">
        <List className="w-4 h-4 md:hidden" />
        <span className="hidden md:inline">Lists</span>
      </TabsTrigger>
    </TabsList>
  );
}
