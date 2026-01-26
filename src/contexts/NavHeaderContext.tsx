import { createContext, useContext, useState, ReactNode } from "react";

interface NavHeaderState {
  pageTitle: string | null;
  isOwnContent: boolean;
}

interface NavHeaderContextType extends NavHeaderState {
  setPageTitle: (title: string | null) => void;
  setIsOwnContent: (isOwn: boolean) => void;
  reset: () => void;
}

const NavHeaderContext = createContext<NavHeaderContextType | null>(null);

export const NavHeaderProvider = ({ children }: { children: ReactNode }) => {
  const [pageTitle, setPageTitle] = useState<string | null>(null);
  const [isOwnContent, setIsOwnContent] = useState(false);

  const reset = () => {
    setPageTitle(null);
    setIsOwnContent(false);
  };

  return (
    <NavHeaderContext.Provider
      value={{ pageTitle, isOwnContent, setPageTitle, setIsOwnContent, reset }}
    >
      {children}
    </NavHeaderContext.Provider>
  );
};

export const useNavHeader = () => {
  const context = useContext(NavHeaderContext);
  if (!context) {
    throw new Error("useNavHeader must be used within NavHeaderProvider");
  }
  return context;
};
