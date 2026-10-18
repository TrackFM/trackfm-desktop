import {
  Pause,
  Play,
  Repeat,
  Shuffle,
  SkipBack,
  SkipForward,
} from "lucide-react";
import { useShallow } from "zustand/shallow";
import { cn } from "cn";
import { useHotkey } from "@tanstack/react-hotkeys";
import { useEffect, useState } from "react";
import { Button } from "../ui/button";
import { Slider } from "../ui/slider";
import { usePlayer } from "@/stores/player";
import { formatTime } from "@/lib/utils";

export default function PlayerControls() {
  const { state, toggle, progress, next, seek, duration } = usePlayer(
    useShallow((state) => ({
      state: state.state,
      toggle: state.toggle,
      progress: state.progress,
      song: state.current,
      duration: state.duration,
      seek: state.seek,
      next: state.next,
    })),
  );

  const [previewDuration, setPreviewDuration] = useState<number | null>(null);

  const sliderValue = previewDuration ?? progress ?? 0;

  useHotkey("Space", toggle);

  return (
    <div className="flex flex-col items-center gap-2.5 w-full justify-center">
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
          {state === "playing" ? <Pause fill="white" /> : <Play fill="white" />}
        </Button>
        <Button size="icon-sm" variant="ghost" disabled={!state} onClick={next}>
          <SkipForward fill="white" />
        </Button>
        <Button size="icon-sm" variant="ghost" disabled={!state}>
          <Repeat />
        </Button>
      </div>
      <div className="hidden items-center gap-2 w-full @xl/player:flex">
        <span className="text-xs opacity-70 w-10 text-right">
          {progress ? formatTime(sliderValue) : null}
        </span>
        <Slider
          min={0}
          max={duration || 100}
          step={0.1}
          value={sliderValue}
          onValueChange={(value) => setPreviewDuration(value as number)}
          onValueCommitted={(value) => {
            seek(value as number);
            setPreviewDuration(null);
          }}
          className="flex-1"
          formatter={(value) => formatTime(value)}
        />
        <Duration sliderValue={sliderValue} duration={duration} />
      </div>
    </div>
  );
}

interface DurationProps {
  duration?: number;
  sliderValue: number;
}

function Duration({ sliderValue, duration }: DurationProps) {
  // TODO: set this in settings
  const [remaining, setRemaining] = useState(
    Boolean(window.localStorage.getItem("duration-display")),
  );

  const changeMode = () => {
    setRemaining((prev) => !prev);
    window.localStorage.setItem("duration-display", remaining.toString());
  };

  return (
    <span
      className="text-xs opacity-70 w-12 text-left hover:cursor-pointer"
      onClick={changeMode}
    >
      {remaining && duration ? "- " : " "}
      {duration
        ? formatTime(remaining ? duration - sliderValue : duration)
        : "--:--"}
    </span>
  );
}
