import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { ThemeProvider } from "next-themes";
import { Analytics } from "@vercel/analytics/react";
import { AlbumPanelProvider } from "@/contexts/AlbumPanelContext";
import { ProfileActionsProvider } from "@/contexts/ProfileActionsContext";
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

const App = () => (
  <ThemeProvider attribute="class" defaultTheme="light" enableSystem={false}>
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <AlbumPanelProvider>
            <ProfileActionsProvider>
              <Routes>
                <Route path="/" element={<Landing />} />
                <Route path="/reset-password" element={<ResetPassword />} />

                {/* Authenticated routes share a single persistent Layout (prevents flash on navigation) */}
                <Route element={<Layout />}>
                  <Route path="/feed" element={<Feed />} />
                  <Route path="/search" element={<Search />} />
                  <Route path="/album/:id" element={<Album />} />
                  <Route path="/artist/:slug" element={<Artist />} />
                  <Route path="/u/:username" element={<Profile />} />
                  <Route path="/list/:id" element={<List />} />
                </Route>

                {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
                <Route path="*" element={<NotFound />} />
              </Routes>
            </ProfileActionsProvider>
          </AlbumPanelProvider>
        </BrowserRouter>
        <Analytics />
      </TooltipProvider>
    </QueryClientProvider>
  </ThemeProvider>
);

export default App;
