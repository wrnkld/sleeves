import { useTheme } from "next-themes";
import { Toaster as Sonner, toast } from "sonner";
import { Check, CircleAlert } from "lucide-react";

type ToasterProps = React.ComponentProps<typeof Sonner>;

const Toaster = ({ ...props }: ToasterProps) => {
  const { theme = "system" } = useTheme();

  return (
    <Sonner
      theme={theme as ToasterProps["theme"]}
      position="bottom-center"
      className="toaster group [&_[data-close-button]]:static [&_[data-close-button]]:order-last [&_[data-close-button]]:ml-auto [&_[data-close-button]]:shrink-0 [&_[data-close-button]]:translate-y-0 [&_[data-close-button]]:!rounded-full [&_[data-close-button]]:!border [&_[data-close-button]]:!border-input [&_[data-close-button]]:!bg-background [&_[data-close-button]]:hover:!bg-accent [&_[data-close-button]]:!text-foreground [&_[data-close-button]]:transition-colors [&>li]:flex [&>li]:items-center"
      closeButton
      icons={{
        success: <Check className="w-4 h-4" />,
        error: <CircleAlert className="w-4 h-4" />,
        warning: <CircleAlert className="w-4 h-4" />,
        info: <CircleAlert className="w-4 h-4" />,
      }}
      toastOptions={{
        classNames: {
          toast:
            "group toast group-[.toaster]:bg-background group-[.toaster]:text-foreground group-[.toaster]:border group-[.toaster]:border-border group-[.toaster]:shadow-lg group-[.toaster]:font-normal group-[.toaster]:py-3 group-[.toaster]:px-4",
          description: "group-[.toast]:text-muted-foreground",
          actionButton: "group-[.toast]:bg-primary group-[.toast]:text-primary-foreground",
          cancelButton: "group-[.toast]:bg-muted group-[.toast]:text-muted-foreground",
          title: "group-[.toast]:font-normal",
        },
      }}
      {...props}
    />
  );
};

export { Toaster, toast };
