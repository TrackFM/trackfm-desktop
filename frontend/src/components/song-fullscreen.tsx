import { useShallow } from "zustand/shallow";
import { useQuery } from "@tanstack/react-query";
import { GetLyrics } from "@services/internal/services/player";
import { useHotkey } from "@tanstack/react-hotkeys";
import { ChevronDown, Music2 } from "lucide-react";
import { Button } from "./ui/button";
import Image from "./ui/image";
import { Lyrics } from "./lyrics";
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
        "absolute inset-0 z-100 bg-cover bg-center bg-no-repeat pt-12",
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
      <Button
        size="icon"
        variant="ghost"
        className="absolute top-0 right-0"
        onClick={toggleFullscreen}
      >
        <ChevronDown />
      </Button>

      <div className="relative flex justify-between items-center h-full">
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
          </div>
        </div>
        <div className="w-1/2 h-full flex min-h-0">
          {!isPending && songLyrics ? (
            <Lyrics
              lyrics={songLyrics}
              active={fullscreen}
              plainLineStyle="text-2xl"
              syncedLineStyle="text-3xl"
              showScrollbar={false}
            />
          ) : null}
        </div>
      </div>
      <Button onClick={toggleFullscreen}>clear</Button>
    </div>
  );
}
