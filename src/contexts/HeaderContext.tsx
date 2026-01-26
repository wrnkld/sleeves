import { createContext, useContext, useState, ReactNode } from "react";

interface HeaderContextValue {
  pageTitle: string;
  actions: ReactNode;
  setPageTitle: (title: string) => void;
  setActions: (actions: ReactNode) => void;
}

const HeaderContext = createContext<HeaderContextValue | null>(null);

export const HeaderProvider = ({ children }: { children: ReactNode }) => {
  const [pageTitle, setPageTitle] = useState("");
  const [actions, setActions] = useState<ReactNode>(null);

  return (
    <HeaderContext.Provider value={{ pageTitle, actions, setPageTitle, setActions }}>
      {children}
    </HeaderContext.Provider>
  );
};

export const useHeader = () => {
  const context = useContext(HeaderContext);
  if (!context) {
    throw new Error("useHeader must be used within HeaderProvider");
  }
  return context;
};
