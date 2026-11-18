import { Ellipsis, Ghost } from "lucide-react";
import { useShallow } from "zustand/shallow";
import { useEffect, useRef } from "react";
import { Panel } from "../ui/panel";
import { ScrollArea } from "../ui/scroll-area";
import { usePlayer } from "@/stores/player";
import { cn } from "@/lib/utils";

export default function LyricsPanel() {
  const { song, progress, seek } = usePlayer(
    useShallow((state) => ({
      song: state.current,
      progress: state.progress ?? 0,
      seek: state.seek,
    })),
  );

  const lyrics = song?.lyrics?.syncedLyrics ?? [];
  const next = lyrics.findIndex(
    (l) => l.timestamp > Math.round(progress * 1000),
  );
  const activeIndex = next === -1 ? lyrics.length - 1 : next - 1;

  const activeRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    activeRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "center",
    });
  }, [activeIndex]);

  return (
    <Panel name="lyrics" group="right" side="right" shortcut="Control+L">
      <div className="flex flex-col gap-4 mx-1 h-full">
        {song && song.lyrics ? (
          <ScrollArea className="flex-1 min-h-0 pr-2">
            <div className="flex flex-col gap-8 items-center py-[40vh]">
              {lyrics.map((l, i) => (
                <span
                  key={`${l.timestamp}`}
                  ref={i === activeIndex ? activeRef : undefined}
                  onClick={() => seek(l.timestamp / 1000)}
                  className={cn(
                    "opacity-30 text-xl font-semibold transition-opacity duration-200 flex items-center min-h-[1.5em] text-center",
                    i === activeIndex && "opacity-100",
                  )}
                >
                  {l.lyric || <Ellipsis className="size-10" />}
                </span>
              ))}
            </div>
          </ScrollArea>
        ) : (
          <div className="text-sm opacity-70 flex flex-col h-full text-center justify-center items-center gap-1.5">
            <Ghost className="opacity-70" />
            Nothing Playing
          </div>
        )}
      </div>
    </Panel>
  );
}
