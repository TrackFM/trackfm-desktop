import { useShallow } from "zustand/shallow";
import { useEffect, useRef, useState } from "react";
import { cn } from "cn";
import { Ellipsis } from "lucide-react";
import { ScrollArea } from "./ui/scroll-area";
import { TooltipText } from "./ui/tooltip";
import LyricsOptions from "./lyrics-options";
import type { TrackLyrics } from "@services/internal/lib/player";
import { usePlayer } from "@/stores/player";
import { useScrollParent } from "@/hooks/use-scroll-parent";
import { formatTime } from "@/lib/utils";

export type lyricsType = "plain" | "synced";

interface LyricsProps {
  lyrics: TrackLyrics;
  active: boolean;

  plainLineStyle?: string;
  syncedLineStyle?: string;

  showScrollbar?: boolean;
}

export function Lyrics({
  lyrics,
  active,
  plainLineStyle,
  syncedLineStyle,
  showScrollbar = true,
}: LyricsProps) {
  const { song, seek, progress } = usePlayer(
    useShallow((state) => ({
      song: state.current,
      progress: state.progress ?? 0,
      seek: state.seek,
    })),
  );

  console.log(lyrics);

  const { containerRef, scrollParent } = useScrollParent([lyrics]);

  const [selectedLyrics, setSelectedLyrics] = useState<lyricsType>("synced");

  const hasPlain =
    (lyrics.plainLyrics && lyrics.plainLyrics.length > 0) ?? false;
  const hasSynced =
    (lyrics.syncedLyrics && lyrics.syncedLyrics.length > 0) ?? false;
  const hasNoLyrics = !hasPlain && !hasSynced;

  const plainLyrics = lyrics.plainLyrics ?? [];
  const syncedLyrics = lyrics.syncedLyrics ?? [];

  const next = syncedLyrics.findIndex(
    (l) => l.timestamp > Math.round(progress * 1000),
  );
  const activeIndex = next === -1 ? syncedLyrics.length - 1 : next - 1;

  const activeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!active || !scrollParent) return;
    scrollParent.scrollTo({ top: 0, behavior: "smooth" });
  }, [song?.id, active, scrollParent, selectedLyrics]);

  useEffect(() => {
    const el = activeRef.current;
    if (!active || activeIndex < 0 || !el || !scrollParent) return;

    const box = scrollParent.getBoundingClientRect();
    const r = el.getBoundingClientRect();
    scrollParent.scrollBy({
      top: r.top - box.top - box.height / 2 + r.height / 2,
      behavior: "smooth",
    });
  }, [activeIndex, active, scrollParent, selectedLyrics]);

  return (
    <ScrollArea
      className="flex-1 min-h-0 pr-1.5"
      thumbClassName="-mr-1"
      showScrollbar={showScrollbar}
    >
      {song && (
        <LyricsOptions
          song={song}
          hasPlain={hasPlain}
          hasSynced={hasSynced}
          hasWordSynced={false}
          selectedLyricsType={selectedLyrics}
          setLyricsType={setSelectedLyrics}
        />
      )}
      <div
        ref={containerRef}
        className="flex flex-col gap-8 items-center pb-12 pt-6 px-1.5"
      >
        <span className="text-center opacity-70">
          {song?.title} by {song?.artists?.map((a) => a.name).join(", ")}
        </span>
        {hasSynced &&
          selectedLyrics === "synced" &&
          syncedLyrics.map((l, i) => (
            <TooltipText
              key={i}
              text={formatTime(l.timestamp / 1000)}
              trigger={
                <button
                  ref={i === activeIndex ? activeRef : undefined}
                  onClick={() => seek(l.timestamp / 1000)}
                  className={cn(
                    "opacity-30 text-xl focus-visible:outline-none font-semibold transition-[opacity,scale] duration-350 flex items-center min-h-[1.5em] text-center hover:cursor-pointer",
                    i === activeIndex
                      ? "opacity-100 scale-105"
                      : "hover:opacity-70",
                    syncedLineStyle,
                  )}
                >
                  {l.lyric || <Ellipsis className="size-10" />}
                </button>
              }
            />
          ))}

        {hasPlain &&
          selectedLyrics === "plain" &&
          plainLyrics.map((l, i) => (
            <span
              key={i}
              className={cn(
                "text-xl focus-visible:outline-none font-semibold flex items-center min-h-[1.5em] text-center",
                plainLineStyle,
              )}
            >
              {l || <Ellipsis className="size-10" />}
            </span>
          ))}

        {hasNoLyrics && (
          <div className="h-full justify-center flex flex-col items-center">
            <Ellipsis className="size-10" />
          </div>
        )}
      </div>
    </ScrollArea>
  );
}
