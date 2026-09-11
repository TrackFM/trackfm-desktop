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
import { Button } from "./ui/button";
import { Slider } from "./ui/slider";
import Image from "./ui/image";
import { usePlayer } from "@/stores/player";
import { cn } from "@/lib/utils";

export default function Player() {
  const playerRef = useRef<HTMLAudioElement>(null);
  const { state, setPlayer, toggle } = usePlayer(
    useShallow((s) => ({
      state: s.state,
      setPlayer: s.setPlayerElement,
      toggle: s.toggle,
    })),
  );

  useEffect(() => setPlayer(playerRef.current), [playerRef]);

  const [slider, setSlider] = useState(0);

  return (
    <div className="w-full sticky border-border bg-input/30 bottom-3 z-10 backdrop-blur-2xl border rounded-2xl p-3 h-22 flex justify-between mx-auto max-w-[90%]">
      {/* image */}
      <div className="flex-1">
        <Image
          className="h-full aspect-square shrink-0 rounded-2xl"
          src="https://jellyfin.douru.fr/Items/376fc44d833ab875640616adbd934c67/Images/Primary?fillHeight=615&fillWidth=615&quality=96&tag=a821a1d76d8800e0a75ddb0315c016cb"
          alt="a"
        />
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
              state === "playing" ? "rounded-md" : "rounded-4xl",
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
          max={100}
          step={1}
          value={[slider]}
          className="w-full"
          onValueChange={(value) => setSlider(value as number)}
        />
      </div>
      <div className="flex-1 flex flex-col justify-center items-end">
        <div className="inline-flex gap-1 items-center w-24">
          <Volume />
          <Slider
            min={0}
            max={100}
            step={1}
            value={[slider]}
            className="w-22"
            onValueChange={(value) => setSlider(value as number)}
          />
        </div>
      </div>
      <audio hidden ref={playerRef} />
    </div>
  );
}
