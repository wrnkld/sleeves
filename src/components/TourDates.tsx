import { ExternalLink } from "lucide-react";

export interface BandsintownEvent {
  id: string;
  datetime: string;
  venue: {
    name: string;
    city: string;
    region: string;
    country: string;
  };
  offers: Array<{
    type: string;
    url: string;
    status: string;
  }>;
  url: string;
}

interface TourDatesProps {
  artistName: string;
  events: BandsintownEvent[];
}

const TourDates = ({ artistName, events }: TourDatesProps) => {
  const formatLocation = (venue: BandsintownEvent["venue"]) => {
    const parts = [venue.city];
    if (venue.region) parts.push(venue.region);
    return parts.join(", ");
  };

  if (events.length === 0) {
    return (
      <p className="text-muted-foreground text-center py-8">No upcoming tour dates</p>
    );
  }

  return (
    <div className="flex flex-wrap gap-2">
      {events.map((event) => {
        const ticketUrl = event.offers?.[0]?.url || event.url;
        const date = new Date(event.datetime);
        const month = date.toLocaleDateString("en-US", { month: "short" });
        const day = date.getDate();
        
        return (
          <a
            key={event.id}
            href={ticketUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3 py-1 text-xs rounded-full border border-border/50 bg-muted/30 hover:bg-accent hover:border-accent transition-colors group"
          >
            <span className="font-medium">{month} {day}</span>
            <span className="text-muted-foreground">·</span>
            <span className="text-muted-foreground truncate max-w-[120px]">{formatLocation(event.venue)}</span>
            <ExternalLink className="w-3 h-3 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
          </a>
        );
      })}
    </div>
  );
};

export default TourDates;
