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
import { useState } from "react";
import { Button } from "../ui/button";
import { Slider } from "../ui/slider";
import Loader from "../icons/loader";
import { TooltipText } from "../ui/tooltip";
import { usePlayer } from "@/stores/player";
import { formatTime } from "@/lib/utils";
import { useSettings } from "@/stores/settings";

export default function PlayerControls() {
  const showBuffered = useSettings((state) => state.settings.showBuffered);

  const {
    element,
    state,
    toggle,
    song,
    progress,
    next,
    previous,
    seek,
    duration,
    isQueueEmpty,
  } = usePlayer(
    useShallow((state) => ({
      element: state.playerElement,
      state: state.state,
      toggle: state.toggle,
      progress: state.progress,
      song: state.current,
      duration: state.duration,
      seek: state.seek,
      next: state.next,
      previous: state.previous,
      isQueueEmpty: state.queue.length === 0,
    })),
  );

  const [previewDuration, setPreviewDuration] = useState<number | null>(null);

  const sliderValue = previewDuration ?? progress ?? 0;

  useHotkey("Space", toggle);

  const bufferedPercentage = showBuffered
    ? element && element.buffered.length > 0 && duration && duration > 0
      ? (element.buffered.end(element.buffered.length - 1) / duration) * 100
      : 0
    : 0;

  return (
    <div className="flex flex-col items-center gap-2.5 w-full justify-center">
      <div className="flex items-center gap-3">
        <TooltipText
          text="Shuffle"
          trigger={
            <Button size="icon-sm" variant="ghost">
              <Shuffle />
            </Button>
          }
        />
        <TooltipText
          text={"Previous"}
          trigger={
            <Button
              size="icon-sm"
              variant="ghost"
              disabled={!state}
              onClick={previous}
            >
              <SkipBack fill="white" />
            </Button>
          }
        />

        <TooltipText
          text={
            state === "playing"
              ? "Pause"
              : state === "loading"
                ? "Loading"
                : "Play"
          }
          trigger={
            <Button
              size="icon-lg"
              className={cn(
                "size-10 transition-[border-radius] duration-200",
                state === "playing" ? "rounded-md" : "rounded-6xl",
              )}
              onClick={toggle}
              disabled={!state || state === "loading"}
            >
              {state === "playing" ? (
                <Pause fill="white" />
              ) : state === "loading" ? (
                <Loader />
              ) : (
                <Play fill="white" />
              )}
            </Button>
          }
        />

        <TooltipText
          text="Next"
          trigger={
            <Button
              size="icon-sm"
              variant="ghost"
              disabled={!state || isQueueEmpty}
              onClick={() => next()}
            >
              <SkipForward fill="white" />
            </Button>
          }
        />
        <TooltipText
          text="Repeat"
          trigger={
            <Button size="icon-sm" variant="ghost" disabled={!state}>
              <Repeat />
            </Button>
          }
        />
      </div>
      <div className="hidden items-center gap-2 w-full @xl/player:flex">
        <span className="text-xs opacity-70 w-10 text-right">
          {progress !== undefined ? formatTime(sliderValue) : null}
        </span>
        <Slider
          min={0}
          max={duration || 100}
          step={0.1}
          value={sliderValue}
          bufferedValue={bufferedPercentage}
          onValueChange={(value) => setPreviewDuration(value as number)}
          onValueCommitted={(value) => {
            seek(value as number);
            setPreviewDuration(null);
          }}
          className="flex-1"
          formatter={(value) => formatTime(value)}
          disabled={state === "loading" || !song}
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
  const [remaining, setRemaining] = useState(
    window.localStorage.getItem("duration-display") === "true",
  );

  const changeMode = () => {
    if (!duration) return;
    setRemaining((prev) => !prev);
    window.localStorage.setItem("duration-display", remaining.toString());
  };

  return (
    <span
      onClick={changeMode}
      className={cn(
        "text-xs opacity-70 w-12 text-left",
        duration && "hover:cursor-pointer",
      )}
    >
      {remaining && duration ? "- " : " "}
      {duration
        ? formatTime(remaining ? duration - sliderValue : duration)
        : "--:--"}
    </span>
  );
}
