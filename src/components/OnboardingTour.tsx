import { useState, useEffect } from "react";

const TOUR_STORAGE_KEY = "sleeves-onboarding-complete";

export const OnboardingTour = () => {
  const [isVisible, setIsVisible] = useState(false);
  const [positions, setPositions] = useState<{
    logo: { x: number; y: number };
    search: { x: number; y: number };
    avatar: { x: number; y: number };
  } | null>(null);

  useEffect(() => {
    if (!localStorage.getItem(TOUR_STORAGE_KEY)) {
      const timer = setTimeout(() => {
        calculatePositions();
        setIsVisible(true);
      }, 600);
      return () => clearTimeout(timer);
    }
  }, []);

  const calculatePositions = () => {
    const logo = document.getElementById("onboarding-logo");
    const search = document.getElementById("onboarding-search");
    const avatar = document.getElementById("onboarding-avatar");

    if (logo && search && avatar) {
      const logoRect = logo.getBoundingClientRect();
      const searchRect = search.getBoundingClientRect();
      const avatarRect = avatar.getBoundingClientRect();

      setPositions({
        logo: { x: logoRect.left + logoRect.width / 2, y: logoRect.bottom + 8 },
        search: { x: searchRect.left + searchRect.width / 2, y: searchRect.bottom + 8 },
        avatar: { x: avatarRect.left + avatarRect.width / 2, y: avatarRect.bottom + 8 },
      });
    }
  };

  const dismiss = () => {
    localStorage.setItem(TOUR_STORAGE_KEY, "true");
    setIsVisible(false);
  };

  if (!isVisible || !positions) return null;

  return (
    <div 
      className="fixed inset-0 z-[100] cursor-pointer"
      onClick={dismiss}
    >
      {/* Hand-drawn arrow pointing to logo */}
      <div 
        className="absolute animate-fade-in"
        style={{ left: positions.logo.x - 20, top: positions.logo.y }}
      >
        <svg width="40" height="60" viewBox="0 0 40 60" fill="none" className="text-foreground">
          <path 
            d="M20 5 C18 15, 22 25, 20 40 M20 40 C15 35, 12 38, 10 33 M20 40 C25 35, 28 38, 30 33" 
            stroke="currentColor" 
            strokeWidth="2" 
            strokeLinecap="round"
            strokeLinejoin="round"
            style={{ strokeDasharray: "none" }}
          />
        </svg>
        <span className="absolute top-[52px] left-1/2 -translate-x-1/2 text-xs text-foreground whitespace-nowrap font-medium">
          home
        </span>
      </div>

      {/* Hand-drawn arrow pointing to search */}
      <div 
        className="absolute animate-fade-in"
        style={{ left: positions.search.x - 20, top: positions.search.y, animationDelay: "100ms" }}
      >
        <svg width="40" height="60" viewBox="0 0 40 60" fill="none" className="text-foreground">
          <path 
            d="M20 5 C22 12, 18 22, 20 40 M20 40 C14 36, 13 37, 9 32 M20 40 C26 36, 27 37, 31 32" 
            stroke="currentColor" 
            strokeWidth="2" 
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        <span className="absolute top-[52px] left-1/2 -translate-x-1/2 text-xs text-foreground whitespace-nowrap font-medium">
          search
        </span>
      </div>

      {/* Hand-drawn arrow pointing to avatar */}
      <div 
        className="absolute animate-fade-in"
        style={{ left: positions.avatar.x - 20, top: positions.avatar.y, animationDelay: "200ms" }}
      >
        <svg width="40" height="60" viewBox="0 0 40 60" fill="none" className="text-foreground">
          <path 
            d="M20 5 C19 14, 21 24, 20 40 M20 40 C16 34, 11 37, 8 33 M20 40 C24 34, 29 37, 32 33" 
            stroke="currentColor" 
            strokeWidth="2" 
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        <span className="absolute top-[52px] left-1/2 -translate-x-1/2 text-xs text-foreground whitespace-nowrap font-medium">
          you
        </span>
      </div>
    </div>
  );
};

export default OnboardingTour;
