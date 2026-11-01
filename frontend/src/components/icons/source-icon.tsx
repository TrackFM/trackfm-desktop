import { Provider } from "@services/internal/lib/player";
import { Files } from "lucide-react";
import { JellyfinIcon } from "./jellyfin-icon";
import { cn } from "@/lib/utils";

interface SourceIconProps {
  type: Provider;
  className?: string;
}

export default function SourceIcon({ type, className }: SourceIconProps) {
  switch (type) {
    case Provider.Files:
      return <Files className={cn("shrink-0", className)} strokeWidth={1.25} />;
    case Provider.Jellyfin:
      return <JellyfinIcon className={cn("shrink-0", className)} />;
    default:
      return null;
  }
}
