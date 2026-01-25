import * as React from "react";
import { X } from "lucide-react";
import {
  Sidebar,
  SidebarContent,
  SidebarHeader,
  SidebarProvider,
  SidebarInset,
  useSidebar,
} from "@/components/ui/sidebar";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";

interface RightPanelProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title?: React.ReactNode;
  children: React.ReactNode;
  footer?: React.ReactNode;
  className?: string;
}

function RightPanelContent({
  title,
  children,
  footer,
  className,
}: Omit<RightPanelProps, "open" | "onOpenChange">) {
  const { setOpen, isMobile, setOpenMobile } = useSidebar();

  const handleClose = () => {
    if (isMobile) {
      setOpenMobile(false);
    } else {
      setOpen(false);
    }
  };

  return (
    <Sidebar
      side="right"
      variant="sidebar"
      collapsible="offcanvas"
      className={cn("border-l", className)}
    >
      <SidebarHeader className="flex-row items-center justify-between p-6 pb-0">
        <div className="text-lg font-semibold">{title}</div>
        <button
          onClick={handleClose}
          className="rounded-sm opacity-70 ring-offset-background transition-opacity hover:opacity-100 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
        >
          <X className="h-4 w-4" />
          <span className="sr-only">Close</span>
        </button>
      </SidebarHeader>
      <SidebarContent className="p-0">
        <ScrollArea className="flex-1">
          <div className="p-6 pt-4">{children}</div>
        </ScrollArea>
      </SidebarContent>
      {footer && (
        <div className="p-6 pt-4 border-t mt-auto">
          {footer}
        </div>
      )}
    </Sidebar>
  );
}

export function RightPanel({
  open,
  onOpenChange,
  title,
  children,
  footer,
  className,
}: RightPanelProps) {
  return (
    <SidebarProvider
      defaultOpen={false}
      open={open}
      onOpenChange={onOpenChange}
      style={
        {
          "--sidebar-width": "24rem",
        } as React.CSSProperties
      }
    >
      <SidebarInset className="min-h-0 flex-1" />
      <RightPanelContent title={title} footer={footer} className={className}>
        {children}
      </RightPanelContent>
    </SidebarProvider>
  );
}

// Wrapper for pages that need the panel - manages layout
interface RightPanelLayoutProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title?: React.ReactNode;
  panel: React.ReactNode;
  footer?: React.ReactNode;
  children: React.ReactNode;
}

export function RightPanelLayout({
  open,
  onOpenChange,
  title,
  panel,
  footer,
  children,
}: RightPanelLayoutProps) {
  return (
    <SidebarProvider
      defaultOpen={false}
      open={open}
      onOpenChange={onOpenChange}
      style={
        {
          "--sidebar-width": "24rem",
        } as React.CSSProperties
      }
    >
      <SidebarInset className="min-h-0 flex-1 bg-muted">{children}</SidebarInset>
      <Sidebar
        side="right"
        variant="sidebar"
        collapsible="offcanvas"
        className="bg-background"
      >
        <SidebarHeader className="flex-row items-center justify-between p-6 pb-0">
          <div className="text-lg font-semibold">{title}</div>
          <CloseButton />
        </SidebarHeader>
        <SidebarContent className="p-0">
          <ScrollArea className="flex-1">
            <div className="p-6 pt-4">{panel}</div>
          </ScrollArea>
        </SidebarContent>
        {footer && (
          <div className="p-6 pt-4 border-t mt-auto">
            {footer}
          </div>
        )}
      </Sidebar>
    </SidebarProvider>
  );
}

function CloseButton() {
  const { setOpen, isMobile, setOpenMobile } = useSidebar();

  const handleClose = () => {
    if (isMobile) {
      setOpenMobile(false);
    } else {
      setOpen(false);
    }
  };

  return (
    <button
      onClick={handleClose}
      className="rounded-sm opacity-70 ring-offset-background transition-opacity hover:opacity-100 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
    >
      <X className="h-4 w-4" />
      <span className="sr-only">Close</span>
    </button>
  );
}
