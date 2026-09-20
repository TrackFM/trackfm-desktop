import { useShallow } from "zustand/shallow";
import { Volume } from "lucide-react";
import { Button } from "../ui/button";
import { Slider } from "../ui/slider";
import { usePlayer } from "@/stores/player";

export default function VolumeControls() {
  const { mute, volume, setVolume } = usePlayer(
    useShallow((state) => ({
      mute: state.mute,
      volume: state.volume,
      setVolume: state.setVolume,
    })),
  );

  return (
    <div className="flex justify-end">
      <div className="flex gap-1 items-center w-26">
        <Button variant="ghost" size="icon" onClick={mute}>
          <Volume />
        </Button>
        <Slider
          className="overscroll-contain"
          min={0}
          max={1}
          step={0.1}
          value={[volume]}
          onValueChange={(value) => setVolume(value as number)}
          onWheel={(e) => {
            if (e.deltaY < 0) setVolume(volume + 0.1);
            else setVolume(volume - 0.1);
          }}
        />
      </div>
    </div>
  );
}
