import { createContext, useContext, useState, ReactNode } from "react";

interface HeaderContent {
  title?: string;
  onClick?: () => void;
}

interface HeaderContextType {
  header: HeaderContent;
  setHeader: (content: HeaderContent) => void;
  clearHeader: () => void;
}

const HeaderContext = createContext<HeaderContextType | undefined>(undefined);

export function HeaderProvider({ children }: { children: ReactNode }) {
  const [header, setHeaderState] = useState<HeaderContent>({});

  const setHeader = (content: HeaderContent) => {
    setHeaderState(content);
  };

  const clearHeader = () => {
    setHeaderState({});
  };

  return (
    <HeaderContext.Provider value={{ header, setHeader, clearHeader }}>
      {children}
    </HeaderContext.Provider>
  );
}

export function useHeader() {
  const context = useContext(HeaderContext);
  if (!context) {
    throw new Error("useHeader must be used within a HeaderProvider");
  }
  return context;
}
