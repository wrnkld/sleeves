import { TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";

export default function ProfileTabsList({ className }: { className?: string }) {
  return (
    <TabsList className={cn("gap-1", className)}>
      <TabsTrigger value="currents">Currents</TabsTrigger>
      <TabsTrigger value="favorites">Favorites</TabsTrigger>
      <TabsTrigger value="lists">Lists</TabsTrigger>
    </TabsList>
  );
}
