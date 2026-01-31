import { PillTabsList, PillTabsTrigger } from "@/components/ui/pill-tabs";
import { cn } from "@/lib/utils";

interface ProfileTabsListProps {
  className?: string;
  value: string;
  onValueChange: (value: string) => void;
}

export default function ProfileTabsList({ className, value, onValueChange }: ProfileTabsListProps) {
  return (
    <PillTabsList className={cn(className)}>
      <PillTabsTrigger value="currents" isActive={value === "currents"} onClick={() => onValueChange("currents")}>
        Currents
      </PillTabsTrigger>
      <PillTabsTrigger value="favorites" isActive={value === "favorites"} onClick={() => onValueChange("favorites")}>
        Favorites
      </PillTabsTrigger>
      <PillTabsTrigger value="lists" isActive={value === "lists"} onClick={() => onValueChange("lists")}>
        Lists
      </PillTabsTrigger>
    </PillTabsList>
  );
}
