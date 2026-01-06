import { useEffect, useState } from "react";
import { ExternalLink } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

interface TourDatesProps {
  artistName: string;
}

interface BandsintownEvent {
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

const TourDates = ({ artistName }: TourDatesProps) => {
  const [events, setEvents] = useState<BandsintownEvent[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!artistName) return;

    const fetchEvents = async () => {
      setLoading(true);
      try {
        const encodedArtist = encodeURIComponent(artistName);
        const response = await fetch(
          `https://rest.bandsintown.com/artists/${encodedArtist}/events?app_id=lovable_music_app&date=upcoming`
        );
        
        if (response.ok) {
          const data = await response.json();
          setEvents(Array.isArray(data) ? data.slice(0, 5) : []);
        }
      } catch (err) {
        console.error("Error fetching tour dates:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchEvents();
  }, [artistName]);

  const formatLocation = (venue: BandsintownEvent["venue"]) => {
    const parts = [venue.city];
    if (venue.region) parts.push(venue.region);
    return parts.join(", ");
  };

  if (loading) {
    return (
      <div className="flex gap-2 overflow-hidden">
        {[1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-6 w-24 rounded-full" />
        ))}
      </div>
    );
  }

  if (events.length === 0) {
    return null;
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
