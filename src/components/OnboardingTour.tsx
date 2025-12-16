import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";

interface TourStep {
  target: string;
  title: string;
  description: string;
  position: "bottom" | "left" | "right";
}

const tourSteps: TourStep[] = [
  {
    target: "onboarding-logo",
    title: "Home",
    description: "Click to go to your feed",
    position: "bottom",
  },
  {
    target: "onboarding-search",
    title: "Search",
    description: "Find albums, artists, lists, and people",
    position: "bottom",
  },
  {
    target: "onboarding-avatar",
    title: "Profile",
    description: "View your profile and settings",
    position: "bottom",
  },
];

const TOUR_STORAGE_KEY = "sleeves-onboarding-complete";

interface OnboardingTourProps {
  isNewUser?: boolean;
}

export const OnboardingTour = ({ isNewUser }: OnboardingTourProps) => {
  const [currentStep, setCurrentStep] = useState(0);
  const [isVisible, setIsVisible] = useState(false);
  const [tooltipPosition, setTooltipPosition] = useState({ top: 0, left: 0 });

  useEffect(() => {
    // Only show if new user and hasn't completed tour
    if (isNewUser && !localStorage.getItem(TOUR_STORAGE_KEY)) {
      // Small delay to ensure header is rendered
      const timer = setTimeout(() => {
        setIsVisible(true);
        updateTooltipPosition(0);
      }, 500);
      return () => clearTimeout(timer);
    }
  }, [isNewUser]);

  const updateTooltipPosition = (stepIndex: number) => {
    const step = tourSteps[stepIndex];
    const element = document.getElementById(step.target);
    
    if (element) {
      const rect = element.getBoundingClientRect();
      const tooltipWidth = 200;
      
      let left = rect.left + rect.width / 2 - tooltipWidth / 2;
      // Keep tooltip within viewport
      left = Math.max(16, Math.min(left, window.innerWidth - tooltipWidth - 16));
      
      setTooltipPosition({
        top: rect.bottom + 12,
        left,
      });
    }
  };

  const handleNext = () => {
    if (currentStep < tourSteps.length - 1) {
      const nextStep = currentStep + 1;
      setCurrentStep(nextStep);
      updateTooltipPosition(nextStep);
    } else {
      completeTour();
    }
  };

  const completeTour = () => {
    localStorage.setItem(TOUR_STORAGE_KEY, "true");
    setIsVisible(false);
  };

  if (!isVisible) return null;

  const step = tourSteps[currentStep];
  const isLastStep = currentStep === tourSteps.length - 1;

  return (
    <>
      {/* Overlay */}
      <div 
        className="fixed inset-0 bg-black/50 z-[100]"
        onClick={completeTour}
      />
      
      {/* Highlight the current element */}
      <HighlightElement targetId={step.target} />
      
      {/* Tooltip */}
      <div
        className="fixed z-[102] w-[200px] bg-popover border border-border rounded-md shadow-lg p-3"
        style={{
          top: tooltipPosition.top,
          left: tooltipPosition.left,
        }}
      >
        {/* Arrow */}
        <div 
          className="absolute -top-2 left-1/2 -translate-x-1/2 w-0 h-0 border-l-8 border-r-8 border-b-8 border-l-transparent border-r-transparent border-b-border"
        />
        <div 
          className="absolute -top-[7px] left-1/2 -translate-x-1/2 w-0 h-0 border-l-8 border-r-8 border-b-8 border-l-transparent border-r-transparent border-b-popover"
        />
        
        <p className="font-medium text-sm">{step.title}</p>
        <p className="text-muted-foreground text-xs mt-1">{step.description}</p>
        
        <div className="flex items-center justify-between mt-3">
          <span className="text-xs text-muted-foreground">
            {currentStep + 1} / {tourSteps.length}
          </span>
          <Button size="sm" onClick={handleNext} className="h-7 text-xs">
            {isLastStep ? "Done" : "Next"}
          </Button>
        </div>
      </div>
    </>
  );
};

const HighlightElement = ({ targetId }: { targetId: string }) => {
  const [rect, setRect] = useState<DOMRect | null>(null);

  useEffect(() => {
    const element = document.getElementById(targetId);
    if (element) {
      setRect(element.getBoundingClientRect());
    }
  }, [targetId]);

  if (!rect) return null;

  return (
    <div
      className="fixed z-[101] rounded-full ring-4 ring-primary/50 bg-transparent pointer-events-none"
      style={{
        top: rect.top - 4,
        left: rect.left - 4,
        width: rect.width + 8,
        height: rect.height + 8,
      }}
    />
  );
};

export default OnboardingTour;
