import { useShallow } from "zustand/shallow";
import { useQuery } from "@tanstack/react-query";
import { GetLyrics } from "@services/internal/services/player";
import { useHotkey } from "@tanstack/react-hotkeys";
import { Minimize2, Music2 } from "lucide-react";
import { Button } from "./ui/button";
import Image from "./ui/image";
import { Lyrics } from "./lyrics";
import LyricsOptions from "./lyrics-options";
import { TooltipText } from "./ui/tooltip";
import type { Track } from "@services/internal/lib/player";
import { usePlayer } from "@/stores/player";
import { cn } from "@/lib/utils";

export default function SongFullscreen() {
  const { toggleFullscreen, fullscreen, song, toggle, isPlaying } = usePlayer(
    useShallow((state) => ({
      toggleFullscreen: state.toggleFullscreen,
      fullscreen: state.fullscreen,
      song: state.current,
      progress: state.progress ?? 0,
      seek: state.seek,
      toggle: state.toggle,
      isPlaying: state.state === "playing",
    })),
  );

  useHotkey("Escape", () => toggleFullscreen(), { enabled: fullscreen });

  const imgSrc = song?.savedImage || song?.image;

  const { data: songLyrics, isPending } = useQuery({
    queryFn: () => GetLyrics(song?.source.id as string, song?.id as string),
    queryKey: ["lyrics", song?.id],
  });

  return (
    <div
      className={cn(
        "absolute inset-0 z-30 bg-cover flex flex-col bg-center bg-no-repeat p-4",
        "transition-[translate,visibility] duration-500 ease-in-out",
        fullscreen
          ? "translate-y-0 visible"
          : "translate-y-full invisible pointer-events-none",
      )}
      style={{
        backgroundImage: `url(${imgSrc})`,
      }}
    >
      <div className="absolute inset-0 bg-black/30 backdrop-blur-2xl" />

      <div className="flex relative justify-end items-center gap-2">
        <LyricsOptions song={song as Track} variant="secondary" size="icon" />

        <TooltipText
          text="Exit fullscreen"
          trigger={
            <Button variant="secondary" size="icon" onClick={toggleFullscreen}>
              <Minimize2 />
            </Button>
          }
        />
      </div>

      <div className="relative flex justify-between items-center flex-1 min-h-0 m-6">
        <div className="flex flex-col items-center gap-4 w-1/2">
          <Image
            src={imgSrc as string}
            alt=""
            className={cn(
              "w-[85%] h-auto max-w-md aspect-square transition-transform duration-250 hover:cursor-pointer",
              isPlaying ? "scale-100" : "scale-90",
            )}
            onClick={toggle}
          >
            <Music2 className="size-1/3 opacity-70" />
          </Image>
          <div className="space-y-2 text-center">
            <h1 className="text-3xl font-bold">{song?.title}</h1>
            <h3 className="text-lg">
              {song?.artists?.map((a) => a.name).join(", ")}
            </h3>
            <h3 className="text-lg">{song?.albumTitle}</h3>
          </div>
        </div>
        <div className="w-1/2 h-full flex flex-col min-h-0">
          {!isPending && songLyrics ? (
            <Lyrics
              lyrics={songLyrics}
              active={fullscreen}
              plainLineClassname="text-3xl"
              syncedLineClassname="text-3xl"
              showScrollbar={false}
            />
          ) : null}
        </div>
      </div>
    </div>
  );
}
