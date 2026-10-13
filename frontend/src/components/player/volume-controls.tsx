import { useShallow } from "zustand/shallow";
import { Volume1, Volume2, VolumeX } from "lucide-react";
import { Button } from "../ui/button";
import { Slider } from "../ui/slider";
import { Tooltip, TooltipContent, TooltipTrigger } from "../ui/tooltip";
import { usePlayer } from "@/stores/player";

export default function VolumeControls() {
  const { mute, volume, setVolume, muted } = usePlayer(
    useShallow((state) => ({
      mute: state.mute,
      volume: state.volume,
      setVolume: state.setVolume,
      muted: state.muted,
    })),
  );

  return (
    <div className="flex justify-end">
      <div className="flex gap-1 items-center w-26">
        <Tooltip>
          <TooltipTrigger
            render={
              <Button variant="ghost" size="icon" onClick={mute}>
                {volume == 0 || muted ? (
                  <VolumeX />
                ) : volume < 0.5 ? (
                  <Volume1 />
                ) : (
                  <Volume2 />
                )}
              </Button>
            }
          />
          <TooltipContent>{muted ? "Unmute" : "Mute"}</TooltipContent>
        </Tooltip>
        <Slider
          className="overscroll-contain"
          min={0}
          max={1}
          step={0.1}
          value={[muted ? 0 : volume]}
          onValueChange={(value) => setVolume(value as number)}
          onWheel={(e) => {
            if (e.deltaY < 0) setVolume(volume + 0.1);
            else setVolume(volume - 0.1);
          }}
          formatter={(value) => `${(value * 100).toFixed(0)} %`}
        />
      </div>
    </div>
  );
}
