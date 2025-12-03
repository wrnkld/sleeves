import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Disc3, ListMusic, Star, Users, Music2, ArrowRight } from "lucide-react";

const Landing = () => {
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
            <span className="relative">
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

      {/* Feature Grid */}
      <section id="features" className="py-20 md:py-28 px-4 bg-muted/30">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold">Everything you need to track your listening.</h2>
            <p className="mt-4 text-lg text-muted-foreground max-w-2xl mx-auto">
              Sleeves gives you the tools to organize, share, and discover music with friends.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            <div className="text-center md:text-left">
              <div className="inline-flex items-center justify-center w-12 h-12 rounded-lg bg-primary/10 text-primary mb-4">
                <ListMusic className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-semibold mb-2">Lists</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Make lists like "Best Can records" or "Rainy day spins." Organize your favorites however you want.
              </p>
            </div>

            <div className="text-center md:text-left">
              <div className="inline-flex items-center justify-center w-12 h-12 rounded-lg bg-primary/10 text-primary mb-4">
                <Star className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-semibold mb-2">Reviews</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Log how albums feel, not just star ratings. Write thoughts that go deeper than a number.
              </p>
            </div>

            <div className="text-center md:text-left">
              <div className="inline-flex items-center justify-center w-12 h-12 rounded-lg bg-primary/10 text-primary mb-4">
                <Users className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-semibold mb-2">Following</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Follow friends and see what they're listening to in your feed. Discover music through people you trust.
              </p>
            </div>

            <div className="text-center md:text-left">
              <div className="inline-flex items-center justify-center w-12 h-12 rounded-lg bg-primary/10 text-primary mb-4">
                <Music2 className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-semibold mb-2">Album pages</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Deep dives into albums with tracklists, editorial notes, and community reviews.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20 md:py-28 px-4">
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
