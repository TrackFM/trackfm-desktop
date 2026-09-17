import { useEffect, useRef, useState } from "react";
import { useShallow } from "zustand/react/shallow";
import {
  Pause,
  Play,
  Repeat,
  Shuffle,
  SkipBack,
  SkipForward,
  Volume,
} from "lucide-react";
import { useHotkey } from "@tanstack/react-hotkeys";
import { Button } from "./ui/button";
import { Slider } from "./ui/slider";
import Image from "./ui/image";
import { usePlayer } from "@/stores/player";
import { cn } from "@/lib/utils";

export default function Player() {
  const playerRef = useRef<HTMLAudioElement>(null);
  const { state, mute, song, progress, setPlayer, toggle, volume, setVolume } =
    usePlayer(
      useShallow((s) => ({
        song: s.current,
        state: s.state,
        progress: s.progress,
        setPlayer: s.setPlayerElement,
        toggle: s.toggle,
        mute: s.mute,
        volume: s.volume,
        setVolume: s.setVolume,
      })),
    );

  useEffect(() => setPlayer(playerRef.current), [playerRef]);

  useHotkey("Space", toggle);

  return (
    <div className="sticky border-border bottom-3 z-10 bg-secondary border rounded-2xl grid grid-cols-3 gap-2 p-3 h-22 mx-3 overflow-hidden">
      {/* image */}
      <div className="flex gap-2.5 items-center h-full">
        <Image
          className="h-full aspect-square shrink-0 rounded-2xl"
          src={
            song?.img ??
            "https://img.icons8.com/ios_filled/1200/music-album.jpg"
          }
          alt={song?.name ?? "Album cover"}
        />
        <div className="flex flex-col min-w-0">
          <h3 className="truncate font-medium">{song?.name}</h3>
          <p className="opacity-70 text-sm truncate">{song?.artist}</p>
          <p className="opacity-70 text-sm truncate">{song?.album}</p>
        </div>
      </div>
      <div className="flex flex-col items-center gap-2.5 flex-1">
        <div className="flex items-center gap-3">
          <Button size="icon-sm" variant="ghost">
            <Shuffle />
          </Button>
          <Button size="icon-sm" variant="ghost" disabled={!state}>
            <SkipBack fill="white" />
          </Button>
          <Button
            size="icon-lg"
            className={cn(
              "size-10 transition-[border-radius] duration-200",
              state === "playing" ? "rounded-md" : "rounded-6xl",
            )}
            onClick={toggle}
            disabled={!state}
          >
            {state === "playing" ? (
              <Pause fill="white" />
            ) : (
              <Play fill="white" />
            )}
          </Button>
          <Button size="icon-sm" variant="ghost" disabled={!state}>
            <SkipForward fill="white" />
          </Button>
          <Button size="icon-sm" variant="ghost" disabled={!state}>
            <Repeat />
          </Button>
        </div>
        <Slider
          min={0}
          max={playerRef.current?.duration}
          step={1}
          value={[progress]}
          className="w-full"
        />
      </div>
      <div className="flex-1 flex flex-col justify-center items-end">
        <div className="inline-flex gap-1 items-center w-24">
          <Button variant="ghost" size="icon" onClick={mute}>
            <Volume />
          </Button>
          <Slider
            min={0}
            max={1}
            step={0.1}
            value={[volume]}
            onValueChange={(value) => setVolume(value as number)}
          />
        </div>
      </div>
      <audio hidden ref={playerRef} />
    </div>
  );
}
