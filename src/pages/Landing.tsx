import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";

const Landing = () => {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-background p-4">
      <div className="text-center space-y-6">
        <h1 className="text-4xl font-bold">Welcome to Sleeves</h1>
        <p className="text-muted-foreground">Track albums, make lists, and follow friends.</p>
        <div className="flex gap-4 justify-center">
          <Button asChild>
            <Link to="/signin?mode=signup">Sign up</Link>
          </Button>
          <Button variant="outline" asChild>
            <Link to="/signin">Sign in</Link>
          </Button>
        </div>
      </div>
    </div>
  );
};

export default Landing;
