import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Ticket, ExternalLink, MapPin, Calendar } from "lucide-react";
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
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!artistName) return;

    const fetchEvents = async () => {
      setLoading(true);
      setError(null);
      try {
        // Using Bandsintown public API with a generic app_id
        const encodedArtist = encodeURIComponent(artistName);
        const response = await fetch(
          `https://rest.bandsintown.com/artists/${encodedArtist}/events?app_id=lovable_music_app&date=upcoming`
        );
        
        if (!response.ok) {
          throw new Error("Failed to fetch events");
        }
        
        const data = await response.json();
        setEvents(Array.isArray(data) ? data.slice(0, 10) : []);
      } catch (err) {
        console.error("Error fetching tour dates:", err);
        setError("Could not load tour dates");
      } finally {
        setLoading(false);
      }
    };

    fetchEvents();
  }, [artistName]);

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString("en-US", {
      weekday: "short",
      month: "short",
      day: "numeric",
    });
  };

  const formatLocation = (venue: BandsintownEvent["venue"]) => {
    const parts = [venue.city];
    if (venue.region) parts.push(venue.region);
    if (venue.country && venue.country !== "United States") parts.push(venue.country);
    return parts.join(", ");
  };

  if (loading) {
    return (
      <Card className="bg-card/50 border-border/50">
        <CardHeader className="pb-3">
          <CardTitle className="text-lg font-semibold flex items-center gap-2">
            <Ticket className="w-5 h-5" />
            Tour Dates
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="flex items-center gap-4">
              <Skeleton className="h-10 w-16" />
              <div className="flex-1 space-y-1">
                <Skeleton className="h-4 w-32" />
                <Skeleton className="h-3 w-24" />
              </div>
            </div>
          ))}
        </CardContent>
      </Card>
    );
  }

  if (error || events.length === 0) {
    return (
      <Card className="bg-card/50 border-border/50">
        <CardHeader className="pb-3">
          <CardTitle className="text-lg font-semibold flex items-center gap-2">
            <Ticket className="w-5 h-5" />
            Tour Dates
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            {error || "No upcoming tour dates"}
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="bg-card/50 border-border/50">
      <CardHeader className="pb-3">
        <CardTitle className="text-lg font-semibold flex items-center gap-2">
          <Ticket className="w-5 h-5" />
          Tour Dates
        </CardTitle>
      </CardHeader>
      <CardContent>
        <ul className="space-y-3">
          {events.map((event) => {
            const ticketUrl = event.offers?.[0]?.url || event.url;
            return (
              <li key={event.id}>
                <a
                  href={ticketUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-start gap-4 group hover:bg-accent/50 -mx-2 px-2 py-2 rounded-lg transition-colors"
                >
                  <div className="flex flex-col items-center justify-center min-w-[3.5rem] text-center">
                    <span className="text-xs text-muted-foreground uppercase">
                      {new Date(event.datetime).toLocaleDateString("en-US", { month: "short" })}
                    </span>
                    <span className="text-xl font-bold leading-tight">
                      {new Date(event.datetime).getDate()}
                    </span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-sm truncate">{event.venue.name}</p>
                    <p className="text-xs text-muted-foreground flex items-center gap-1">
                      <MapPin className="w-3 h-3 flex-shrink-0" />
                      {formatLocation(event.venue)}
                    </p>
                  </div>
                  <ExternalLink className="w-4 h-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0 mt-1" />
                </a>
              </li>
            );
          })}
        </ul>
        <p className="text-xs text-muted-foreground mt-4 text-center">
          Powered by Bandsintown
        </p>
      </CardContent>
    </Card>
  );
};

export default TourDates;
