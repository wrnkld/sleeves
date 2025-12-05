import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { ThemeProvider } from "next-themes";
import Landing from "./pages/Landing";
import ResetPassword from "./pages/ResetPassword";

import Feed from "./pages/Feed";
import Search from "./pages/Search";
import Album from "./pages/Album";
import Artist from "./pages/Artist";
import Profile from "./pages/Profile";
import List from "./pages/List";
import Layout from "./components/Layout";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

// Fix malformed URLs with encoded query strings (e.g., /feed%3Ftab=new -> /feed?tab=new)
if (window.location.pathname.includes('%3F') || window.location.pathname.includes('%3f')) {
  const decoded = decodeURIComponent(window.location.pathname);
  if (decoded.includes('?')) {
    const [path, query] = decoded.split('?');
    window.history.replaceState(null, '', `${path}?${query}${window.location.hash}`);
  }
}

const App = () => (
  <ThemeProvider attribute="class" defaultTheme="light" enableSystem={false}>
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<Landing />} />
            <Route path="/reset-password" element={<ResetPassword />} />
            <Route path="/feed" element={<Layout><Feed /></Layout>} />
            <Route path="/search" element={<Layout><Search /></Layout>} />
            <Route path="/album/:id" element={<Layout><Album /></Layout>} />
            <Route path="/artist/:id" element={<Layout><Artist /></Layout>} />
            <Route path="/u/:username" element={<Layout><Profile /></Layout>} />
            <Route path="/list/:id" element={<Layout><List /></Layout>} />
            {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
            <Route path="*" element={<NotFound />} />
          </Routes>
        </BrowserRouter>
      </TooltipProvider>
    </QueryClientProvider>
  </ThemeProvider>
);

export default App;
