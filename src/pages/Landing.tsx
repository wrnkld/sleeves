import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Disc3 } from "lucide-react";

const Landing = () => {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-background p-4">
      <div className="text-center space-y-4">
        <div className="flex items-center justify-center gap-2">
          <Disc3 className="w-6 h-6" />
          <h1 className="text-lg font-medium">Sleeves</h1>
        </div>
        <p className="text-sm text-muted-foreground">Track albums, make lists, and follow friends.</p>
        <div className="flex gap-3 justify-center pt-2">
          <Button size="sm" asChild>
            <Link to="/signin?mode=signup">Sign up</Link>
          </Button>
          <Button size="sm" variant="outline" asChild>
            <Link to="/signin">Sign in</Link>
          </Button>
        </div>
      </div>
    </div>
  );
};

export default Landing;
