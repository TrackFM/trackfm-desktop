import { cn } from "@/lib/utils";

interface MusicPlayingProps {
  className?: string;
}

export default function MusicPlaying({ className }: MusicPlayingProps) {
  return (
    <div className="flex items-center gap-0.5">
      <span
        className={cn(
          "animate-bar-left h-4.5 w-1 bg-foreground rounded-2xl",
          className,
        )}
      />
      <span
        className={cn(
          "animate-bar-center h-4.5 w-1 bg-foreground rounded-2xl",
          className,
        )}
      />
      <span
        className={cn(
          "animate-bar-right h-4.5 w-1 bg-foreground rounded-2xl",
          className,
        )}
      />
    </div>
  );
}
