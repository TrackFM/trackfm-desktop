import { useEffect, useRef } from "react";
import SongInfo from "./song-info";
import PlayerControls from "./controls";
import VolumeControls from "./volume-controls";
import { usePlayer } from "@/stores/player";

export default function Player() {
  const playerRef = useRef<HTMLAudioElement>(null);

  const setPlayer = usePlayer((state) => state.setPlayerElement);

  useEffect(() => setPlayer(playerRef.current), [playerRef]);

  return (
    <div className="@container/player sticky border-border bottom-3 z-10 bg-secondary mb-3 border rounded-2xl grid grid-cols-[minmax(0,1fr)_minmax(15rem,28rem)_minmax(0,1fr)] gap-2 p-3 h-full max-h-22 mx-3 overflow-hidden overscroll-contain">
      <SongInfo />

      <PlayerControls />

      <VolumeControls />

      <audio hidden ref={playerRef} />
    </div>
  );
}
