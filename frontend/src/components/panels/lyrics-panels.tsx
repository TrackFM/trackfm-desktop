import { Ellipsis, Ghost } from "lucide-react";
import { useShallow } from "zustand/shallow";
import { useEffect, useRef } from "react";
import { useQuery } from "@tanstack/react-query";
import { GetLyrics } from "@services/internal/services/player";
import { Panel } from "../ui/panel";
import { ScrollArea } from "../ui/scroll-area";
import { TooltipText } from "../ui/tooltip";
import Loader from "../icons/loader";
import { usePlayer } from "@/stores/player";
import { usePanels } from "@/stores/panels";
import { cn, formatTime } from "@/lib/utils";
import { useScrollParent } from "@/hooks/use-scroll-parent";

export default function LyricsPanel() {
  const { song, progress, seek } = usePlayer(
    useShallow((state) => ({
      song: state.current,
      progress: state.progress ?? 0,
      seek: state.seek,
    })),
  );
  const open = usePanels((state) => state.panels.lyrics?.open ?? false);

  const { containerRef, scrollParent } = useScrollParent([song?.id, open]);

  const { data: songLyrics, isPending } = useQuery({
    queryFn: () => GetLyrics(song?.source.id as string, song?.id as string),
    queryKey: ["lyrics", song?.id],
  });

  const hasPlain =
    songLyrics?.plainLyrics && songLyrics?.plainLyrics.length > 0;
  const hasSynced =
    songLyrics?.syncedLyrics && songLyrics?.syncedLyrics.length > 0;

  const hasNoLyrics = hasPlain && hasSynced;

  const plainLyrics = songLyrics?.plainLyrics ?? [];
  const syncedLyrics = songLyrics?.syncedLyrics ?? [];

  const next = syncedLyrics.findIndex(
    (l) => l.timestamp > Math.round(progress * 1000),
  );
  const activeIndex = next === -1 ? syncedLyrics.length - 1 : next - 1;

  const activeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open || !scrollParent) return;
    scrollParent.scrollTo({ top: 0, behavior: "smooth" });
  }, [song?.id, open, scrollParent]);

  useEffect(() => {
    const el = activeRef.current;
    if (!open || activeIndex < 0 || !el || !scrollParent) return;

    const box = scrollParent.getBoundingClientRect();
    const r = el.getBoundingClientRect();
    scrollParent.scrollBy({
      top: r.top - box.top - box.height / 2 + r.height / 2,
      behavior: "smooth",
    });
  }, [activeIndex, open, scrollParent]);

  return (
    <Panel name="lyrics" group="right" side="right" shortcut="Control+L">
      <div className="flex flex-col gap-4 mx-1 h-full">
        {song && !isPending ? (
          <ScrollArea className="flex-1 min-h-0 pr-1.5" thumbClassName="-mr-1">
            <div
              ref={containerRef}
              className="flex flex-col gap-8 items-center py-12 px-1.5"
            >
              <span className="text-center opacity-70">
                {song.title} by {song.artists?.map((a) => a.name).join(", ")}
              </span>
              {hasPlain ? (
                plainLyrics.map((l, i) => (
                  <span
                    key={i}
                    className="text-xl focus-visible:outline-none font-semibold flex items-center min-h-[1.5em] text-center"
                  >
                    {l || <Ellipsis className="size-10" />}
                  </span>
                ))
              ) : hasSynced ? (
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
                        )}
                      >
                        {l.lyric || <Ellipsis className="size-10" />}
                      </button>
                    }
                  />
                ))
              ) : (
                <div className="h-full justify-center flex flex-col items-center">
                  <Ellipsis className="size-10" />
                </div>
              )}
            </div>
          </ScrollArea>
        ) : isPending ? (
          <div className="flex-1 justify-center flex flex-col items-center gap-2">
            <Loader className="size-6" />
            Fetching Lyrics...
          </div>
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
