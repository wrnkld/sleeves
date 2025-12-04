import { Link } from "react-router-dom";
import { Disc3 } from "lucide-react";

const Landing = () => {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-background p-4">
      <div className="text-center space-y-4">
        <div className="flex items-center justify-center gap-2">
          <Disc3 className="w-4 h-4" />
          <h1 className="text-base">Sleeves</h1>
        </div>
        <p className="text-muted-foreground text-sm">Track albums, make lists, and follow friends.</p>
        <div className="flex gap-3 justify-center pt-2">
          <Link to="/signin?mode=signup" className="text-sm hover:text-foreground transition-colors">
            Sign up
          </Link>
          <Link to="/signin" className="text-sm text-muted-foreground hover:text-foreground transition-colors">
            Sign in
          </Link>
        </div>
      </div>
    </div>
  );
};

export default Landing;
