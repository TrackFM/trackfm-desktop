import { ScrollArea } from "./ui/scroll-area";

import type { PropsWithChildren } from "react";

import { cn } from "@/lib/utils";

interface AppContentProps extends PropsWithChildren {
  className?: string;
  scrollable?: boolean;
}

export default function AppContent({
  children,
  className,
  scrollable = true,
}: AppContentProps) {
  if (!scrollable) {
    return (
      <div
        className={cn(
          "flex-1 min-h-0 @container/app-content pt-14 px-3 flex flex-col overflow-hidden",
          className,
        )}
      >
        {children}
      </div>
    );
  }

  return (
    <ScrollArea
      className={cn("flex-1 min-h-0 @container/app-content", className)}
    >
      <div className="pt-14 px-3 flex flex-col flex-1 min-h-full">{children}</div>
    </ScrollArea>
  );
}
