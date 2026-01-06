import { useEffect, useRef } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Ticket } from "lucide-react";

interface TourDatesProps {
  artistName: string;
}

const TourDates = ({ artistName }: TourDatesProps) => {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!containerRef.current || !artistName) return;

    // Clear previous widget
    containerRef.current.innerHTML = "";

    // Create the Bandsintown widget script
    const script = document.createElement("script");
    script.src = "https://widget.bandsintown.com/main.min.js";
    script.charset = "utf-8";
    
    // Create the widget container with data attributes
    const widgetDiv = document.createElement("a");
    widgetDiv.className = "bit-widget-initializer";
    widgetDiv.setAttribute("data-artist-name", artistName);
    widgetDiv.setAttribute("data-display-local-dates", "false");
    widgetDiv.setAttribute("data-display-past-dates", "false");
    widgetDiv.setAttribute("data-auto-style", "false");
    widgetDiv.setAttribute("data-text-color", "hsl(var(--foreground))");
    widgetDiv.setAttribute("data-link-color", "hsl(var(--primary))");
    widgetDiv.setAttribute("data-background-color", "transparent");
    widgetDiv.setAttribute("data-display-limit", "10");
    widgetDiv.setAttribute("data-link-text-color", "hsl(var(--primary-foreground))");
    widgetDiv.setAttribute("data-display-lineup", "false");
    widgetDiv.setAttribute("data-display-play-my-city", "true");
    widgetDiv.setAttribute("data-separator-color", "hsl(var(--border))");

    containerRef.current.appendChild(widgetDiv);
    containerRef.current.appendChild(script);

    return () => {
      if (containerRef.current) {
        containerRef.current.innerHTML = "";
      }
    };
  }, [artistName]);

  return (
    <Card className="bg-card/50 border-border/50">
      <CardHeader className="pb-3">
        <CardTitle className="text-lg font-semibold flex items-center gap-2">
          <Ticket className="w-5 h-5" />
          Tour Dates
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div 
          ref={containerRef} 
          className="min-h-[100px] [&_.bit-widget]:!bg-transparent [&_.bit-top-track-button]:!bg-primary [&_.bit-top-track-button]:!text-primary-foreground [&_.bit-event]:!border-border/30 [&_.bit-venue]:!text-muted-foreground [&_.bit-date]:!text-foreground [&_.bit-details]:!text-muted-foreground"
        />
        <p className="text-xs text-muted-foreground mt-4 text-center">
          Powered by Bandsintown
        </p>
      </CardContent>
    </Card>
  );
};

export default TourDates;
