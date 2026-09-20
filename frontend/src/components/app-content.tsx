import type { PropsWithChildren } from "react";
import { cn } from "@/lib/utils";

interface AppContentProps extends PropsWithChildren {
  className?: string;
}

export default function AppContent({ children, className }: AppContentProps) {
  return (
    <div className={cn("px-3 @container/app-content", className)}>
      {children}
    </div>
  );
}
