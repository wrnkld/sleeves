import { Link } from "react-router-dom";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Disc3, ListMusic, Star, Users, Music2, ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";

const features = [
  {
    name: "Lists",
    description: "Create and curate lists of your favorite albums. Best of the year, rainy day vibes, road trip essentials—organize however you want.",
    icon: ListMusic,
  },
  {
    name: "Reviews",
    description: "Rate albums and write your thoughts. Half-star ratings let you be precise. Your reviews become part of the album's community page.",
    icon: Star,
  },
  {
    name: "Following",
    description: "Follow friends and see what they're spinning in your feed. Discover new music through people whose taste you trust.",
    icon: Users,
  },
  {
    name: "Album pages",
    description: "Every album has a dedicated page with tracklists, editorial notes, community reviews, and lists it appears on.",
    icon: Music2,
  },
];

const testimonials = [
  {
    body: "Finally, a place to keep track of everything I'm listening to. The lists feature is exactly what I've been looking for.",
    author: "Sarah Chen",
    role: "Music blogger",
  },
  {
    body: "I love seeing what my friends are spinning. It's like the old days of browsing someone's record collection.",
    author: "Marcus Johnson",
    role: "DJ & Producer",
  },
  {
    body: "The half-star ratings are a game changer. Sometimes an album is definitely a 3.5, not a 3 or a 4.",
    author: "Emma Rodriguez",
    role: "Vinyl collector",
  },
  {
    body: "Clean design, no clutter, just music. This is what I wanted from a music tracking app.",
    author: "James Liu",
    role: "Software engineer",
  },
  {
    body: "I've discovered so many great albums just by following a few people with good taste.",
    author: "Olivia Park",
    role: "Playlist curator",
  },
  {
    body: "Writing reviews helps me actually process how I feel about an album instead of just moving on to the next one.",
    author: "David Kim",
    role: "Music teacher",
  },
];

const Landing = () => {
  const [activeFeature, setActiveFeature] = useState(0);

  return (
    <div className="min-h-screen bg-background">
      {/* Navbar */}
      <header className="py-6">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between">
          <div className="flex items-center gap-8">
            <Link to="/" className="flex items-center gap-2 hover:opacity-80 transition-opacity">
              <Disc3 className="w-8 h-8 text-primary" strokeWidth={1.5} />
              <span className="font-semibold text-xl">Sleeves</span>
            </Link>
            <nav className="hidden md:flex items-center gap-6">
              <a href="#features" className="text-sm text-muted-foreground hover:text-foreground transition-colors">Features</a>
              <a href="#testimonials" className="text-sm text-muted-foreground hover:text-foreground transition-colors">Testimonials</a>
            </nav>
          </div>
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="sm" asChild>
              <Link to="/login">Sign in</Link>
            </Button>
            <Button size="sm" asChild>
              <Link to="/login">Get started</Link>
            </Button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="pt-16 pb-24 md:pt-24 md:pb-32 px-4">
        <div className="max-w-4xl mx-auto text-center">
          <h1 className="text-4xl md:text-6xl lg:text-7xl font-bold tracking-tight leading-tight">
            The social app
            <br />
            <span className="relative inline-block">
              <span className="text-primary">for albums</span>
              <svg
                className="absolute -bottom-2 left-0 w-full"
                viewBox="0 0 200 12"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  d="M2 8.5C50 2 100 2 198 8.5"
                  stroke="hsl(var(--primary))"
                  strokeWidth="3"
                  strokeLinecap="round"
                  opacity="0.4"
                />
              </svg>
            </span>
            .
          </h1>
          <p className="mt-8 text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto leading-relaxed">
            Track what you're spinning. Create lists. Write reviews. Follow friends and discover what they're listening to.
          </p>
          <div className="mt-10 flex flex-col sm:flex-row gap-4 justify-center">
            <Button size="lg" className="px-8" asChild>
              <Link to="/login">Sign up</Link>
            </Button>
            <Button size="lg" variant="outline" className="gap-2" asChild>
              <Link to="/feed">
                Open the app
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          </div>
        </div>
      </section>

      {/* Big Feature Section with Tabs */}
      <section id="features" className="py-20 md:py-28 px-4 bg-primary text-primary-foreground">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-bold">Everything you need to track your listening.</h2>
            <p className="mt-4 text-lg text-primary-foreground/70 max-w-2xl mx-auto">
              Sleeves gives you the tools to organize, share, and discover music with friends.
            </p>
          </div>
          
          {/* Feature Tabs */}
          <div className="flex flex-wrap justify-center gap-2 mb-12">
            {features.map((feature, index) => (
              <button
                key={feature.name}
                onClick={() => setActiveFeature(index)}
                className={cn(
                  "flex items-center gap-2 px-5 py-3 rounded-full text-sm font-medium transition-all",
                  activeFeature === index
                    ? "bg-background text-foreground shadow-lg"
                    : "bg-primary-foreground/10 text-primary-foreground hover:bg-primary-foreground/20"
                )}
              >
                <feature.icon className="w-4 h-4" />
                {feature.name}
              </button>
            ))}
          </div>

          {/* Feature Content */}
          <div className="grid md:grid-cols-2 gap-12 items-center">
            <div className="order-2 md:order-1">
              <h3 className="text-2xl font-bold mb-4">{features[activeFeature].name}</h3>
              <p className="text-lg text-primary-foreground/80 leading-relaxed">
                {features[activeFeature].description}
              </p>
            </div>
            <div className="order-1 md:order-2">
              {/* Mock UI Preview */}
              <div className="bg-background rounded-lg p-6 shadow-2xl">
                <div className="space-y-4">
                  {activeFeature === 0 && (
                    <>
                      <div className="text-foreground font-medium text-sm mb-3">Your Lists</div>
                      {["Best of 2024", "Late night vibes", "Road trip essentials"].map((list, i) => (
                        <div key={i} className="flex items-center gap-3 p-2 rounded-md bg-muted/50">
                          <div className="grid grid-cols-2 gap-0.5 w-10 h-10">
                            {[...Array(4)].map((_, j) => (
                              <div key={j} className="bg-muted rounded-sm" />
                            ))}
                          </div>
                          <span className="text-foreground text-sm">{list}</span>
                        </div>
                      ))}
                    </>
                  )}
                  {activeFeature === 1 && (
                    <>
                      <div className="text-foreground font-medium text-sm mb-3">Recent Reviews</div>
                      {[4.5, 3.5, 5].map((rating, i) => (
                        <div key={i} className="flex items-center gap-3 p-2 rounded-md bg-muted/50">
                          <div className="w-10 h-10 bg-muted rounded-sm" />
                          <div className="flex-1">
                            <div className="flex gap-0.5">
                              {[...Array(5)].map((_, j) => (
                                <Star
                                  key={j}
                                  className={cn(
                                    "w-3 h-3",
                                    j < Math.floor(rating) ? "fill-primary text-primary" : "fill-muted text-muted"
                                  )}
                                />
                              ))}
                            </div>
                          </div>
                        </div>
                      ))}
                    </>
                  )}
                  {activeFeature === 2 && (
                    <>
                      <div className="text-foreground font-medium text-sm mb-3">Activity Feed</div>
                      {["added to favorites", "listening to", "reviewed"].map((action, i) => (
                        <div key={i} className="flex items-center gap-3 p-2 rounded-md bg-muted/50">
                          <div className="w-6 h-6 bg-muted rounded-full" />
                          <span className="text-muted-foreground text-xs">{action}</span>
                          <div className="w-8 h-8 bg-muted rounded-sm ml-auto" />
                        </div>
                      ))}
                    </>
                  )}
                  {activeFeature === 3 && (
                    <>
                      <div className="flex gap-4 mb-4">
                        <div className="w-20 h-20 bg-muted rounded-sm" />
                        <div className="flex-1">
                          <div className="h-3 w-24 bg-muted rounded mb-2" />
                          <div className="h-2 w-16 bg-muted rounded" />
                        </div>
                      </div>
                      <div className="space-y-2">
                        {[...Array(4)].map((_, i) => (
                          <div key={i} className="flex items-center gap-2 text-xs text-muted-foreground">
                            <span className="w-4">{i + 1}</span>
                            <div className="h-2 flex-1 bg-muted rounded" />
                            <span>3:24</span>
                          </div>
                        ))}
                      </div>
                    </>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section id="testimonials" className="py-20 md:py-28 px-4">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold">Loved by music lovers.</h2>
            <p className="mt-4 text-lg text-muted-foreground max-w-2xl mx-auto">
              Join thousands of people who use Sleeves to track their listening.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {testimonials.map((testimonial, index) => (
              <figure key={index} className="rounded-lg bg-muted/30 p-6">
                <blockquote className="text-foreground leading-relaxed">
                  "{testimonial.body}"
                </blockquote>
                <figcaption className="mt-4 flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-muted" />
                  <div>
                    <div className="font-medium text-sm">{testimonial.author}</div>
                    <div className="text-xs text-muted-foreground">{testimonial.role}</div>
                  </div>
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20 md:py-28 px-4 bg-muted/30">
        <div className="max-w-2xl mx-auto text-center">
          <h2 className="text-3xl md:text-4xl font-bold">Ready to start?</h2>
          <p className="mt-4 text-lg text-muted-foreground">
            Join Sleeves and start tracking your listening.
          </p>
          <Button size="lg" className="mt-8 px-8" asChild>
            <Link to="/login">Sign up</Link>
          </Button>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-12 px-4 border-t border-border">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Disc3 className="w-5 h-5 text-primary" strokeWidth={1.5} />
            <span className="font-semibold">Sleeves</span>
          </div>
          <span className="text-sm text-muted-foreground">Hello world</span>
        </div>
      </footer>
    </div>
  );
};

export default Landing;
