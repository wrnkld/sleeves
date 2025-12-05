import { useLocation, useNavigate } from "react-router-dom";
import { useEffect } from "react";

const NotFound = () => {
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    // Check if the path contains encoded query string (%3F = ?)
    // This happens when bookmarks/links are malformed
    if (location.pathname.includes('%3F') || location.pathname.includes('%3f')) {
      const decodedPath = decodeURIComponent(location.pathname);
      // If decoding produces a different path with a query string, redirect
      if (decodedPath.includes('?')) {
        const [path, queryString] = decodedPath.split('?');
        navigate(`${path}?${queryString}`, { replace: true });
        return;
      }
    }
    
    console.error("404 Error: User attempted to access non-existent route:", location.pathname);
  }, [location.pathname, navigate]);

  // Don't show 404 if we're about to redirect
  if (location.pathname.includes('%3F') || location.pathname.includes('%3f')) {
    return null;
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-muted">
      <div className="text-center">
        <h1 className="mb-4 text-4xl font-bold">404</h1>
        <p className="mb-4 text-xl text-muted-foreground">Oops! Page not found</p>
        <a href="/" className="text-primary underline hover:text-primary/90">
          Return to Home
        </a>
      </div>
    </div>
  );
};

export default NotFound;
