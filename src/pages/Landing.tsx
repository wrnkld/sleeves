import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Disc3, ListMusic, Star, Users, Music2, ArrowRight } from "lucide-react";

const Landing = () => {
  return (
    <div className="min-h-screen bg-background">
      {/* Navbar */}
      <header className="sticky top-0 z-50 border-b border-border bg-background/80 backdrop-blur-xl">
        <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2 hover:opacity-80 transition-opacity">
            <Disc3 className="w-6 h-6" strokeWidth={1.5} />
            <span className="font-semibold text-lg">Sleeves</span>
          </Link>
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="sm" asChild>
              <Link to="/login">Log in</Link>
            </Button>
            <Button size="sm" asChild>
              <Link to="/feed">Open app</Link>
            </Button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="py-20 md:py-32 px-4">
        <div className="max-w-4xl mx-auto text-center">
          <h1 className="text-5xl md:text-7xl font-bold tracking-tight mb-6">
            Sleeves
          </h1>
          <p className="text-xl md:text-2xl text-muted-foreground mb-10 max-w-2xl mx-auto">
            The social app for albums. Track what you're spinning. Share what you love.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Button size="lg" asChild>
              <Link to="/login">Sign up free</Link>
            </Button>
            <Button size="lg" variant="outline" asChild>
              <Link to="/feed">
                Open the app
                <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
            </Button>
          </div>
        </div>

        {/* Mock Preview */}
        <div className="max-w-4xl mx-auto mt-16 px-4">
          <div className="border border-border rounded-lg p-4 md:p-8 bg-card/50">
            <div className="grid grid-cols-3 md:grid-cols-5 gap-3">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="aspect-square bg-muted rounded-md" />
              ))}
            </div>
            <div className="mt-4 flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-muted" />
              <div className="flex-1">
                <div className="h-3 w-24 bg-muted rounded" />
                <div className="h-2 w-16 bg-muted rounded mt-1.5" />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* What is Sleeves */}
      <section className="py-16 md:py-24 px-4 border-t border-border">
        <div className="max-w-3xl mx-auto">
          <h2 className="text-3xl md:text-4xl font-bold mb-8 text-center">What is Sleeves?</h2>
          <div className="space-y-6 text-lg text-muted-foreground">
            <p>
              Sleeves is a place to track what you're listening to—whether it's an album on repeat or something you finally got around to hearing.
            </p>
            <p>
              Create lists of your favorite records, write reviews that go beyond star ratings, and follow friends to see what they're spinning.
            </p>
            <p>
              It's Letterboxd for music. Simple, social, and built for people who care about albums.
            </p>
          </div>
        </div>
      </section>

      {/* Feature Grid */}
      <section className="py-16 md:py-24 px-4 border-t border-border bg-muted/30">
        <div className="max-w-5xl mx-auto">
          <h2 className="text-3xl md:text-4xl font-bold mb-12 text-center">Features</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <Card className="bg-card">
              <CardHeader>
                <ListMusic className="w-8 h-8 mb-2 text-muted-foreground" />
                <CardTitle className="text-lg">Lists</CardTitle>
              </CardHeader>
              <CardContent className="text-sm text-muted-foreground">
                Make lists like "Best Can records" or "Rainy day spins." Organize your favorites.
              </CardContent>
            </Card>

            <Card className="bg-card">
              <CardHeader>
                <Star className="w-8 h-8 mb-2 text-muted-foreground" />
                <CardTitle className="text-lg">Reviews</CardTitle>
              </CardHeader>
              <CardContent className="text-sm text-muted-foreground">
                Log how albums feel, not just star ratings. Write thoughts that go deeper.
              </CardContent>
            </Card>

            <Card className="bg-card">
              <CardHeader>
                <Users className="w-8 h-8 mb-2 text-muted-foreground" />
                <CardTitle className="text-lg">Following & Feed</CardTitle>
              </CardHeader>
              <CardContent className="text-sm text-muted-foreground">
                Follow friends and see what they're listening to in your feed.
              </CardContent>
            </Card>

            <Card className="bg-card">
              <CardHeader>
                <Music2 className="w-8 h-8 mb-2 text-muted-foreground" />
                <CardTitle className="text-lg">Album Pages</CardTitle>
              </CardHeader>
              <CardContent className="text-sm text-muted-foreground">
                Deep dives into albums with tracklists, editorial notes, and community reviews.
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* How it Works */}
      <section className="py-16 md:py-24 px-4 border-t border-border">
        <div className="max-w-4xl mx-auto">
          <h2 className="text-3xl md:text-4xl font-bold mb-12 text-center">How it works</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="text-center">
              <div className="w-12 h-12 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-xl font-bold mx-auto mb-4">
                1
              </div>
              <h3 className="font-semibold mb-2">Sign up with email</h3>
              <p className="text-sm text-muted-foreground">Create your account in seconds.</p>
            </div>
            <div className="text-center">
              <div className="w-12 h-12 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-xl font-bold mx-auto mb-4">
                2
              </div>
              <h3 className="font-semibold mb-2">Search & log albums</h3>
              <p className="text-sm text-muted-foreground">Find albums and mark what you're listening to.</p>
            </div>
            <div className="text-center">
              <div className="w-12 h-12 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-xl font-bold mx-auto mb-4">
                3
              </div>
              <h3 className="font-semibold mb-2">Follow & build lists</h3>
              <p className="text-sm text-muted-foreground">Connect with friends and curate your collection.</p>
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-16 md:py-24 px-4 border-t border-border bg-muted/30">
        <div className="max-w-2xl mx-auto text-center">
          <h2 className="text-3xl md:text-4xl font-bold mb-6">Ready to start?</h2>
          <p className="text-lg text-muted-foreground mb-8">
            Join Sleeves and start tracking your listening.
          </p>
          <Button size="lg" asChild>
            <Link to="/login">Sign up free</Link>
          </Button>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-8 px-4 border-t border-border">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Disc3 className="w-5 h-5" strokeWidth={1.5} />
            <span className="font-semibold">Sleeves</span>
          </div>
          <div className="flex items-center gap-6 text-sm text-muted-foreground">
            <Link to="#" className="hover:text-foreground transition-colors">About</Link>
            <Link to="#" className="hover:text-foreground transition-colors">Contact</Link>
            <Link to="#" className="hover:text-foreground transition-colors">Privacy</Link>
            <Link to="#" className="hover:text-foreground transition-colors">Terms</Link>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Landing;
