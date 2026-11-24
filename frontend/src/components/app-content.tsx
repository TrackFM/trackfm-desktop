import { ScrollArea } from "./ui/scroll-area";

import type { PropsWithChildren } from "react";

import { cn } from "@/lib/utils";

interface AppContentProps extends PropsWithChildren {
  className?: string;
}

export default function AppContent({ children, className }: AppContentProps) {
  return (
    <ScrollArea
      className={cn("flex-1 min-h-0 @container/app-content", className)}
    >
      <div className="pt-14 px-3 pb-2 flex flex-col flex-1 min-h-full">
        {children}
      </div>
    </ScrollArea>
  );
}
