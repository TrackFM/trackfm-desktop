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
    <div className="sticky border-border bottom-3 z-10 bg-secondary border rounded-2xl grid grid-cols-3 gap-2 p-3 h-22 mx-3 overflow-hidden">
      <SongInfo />

      <PlayerControls />

      <VolumeControls />

      <audio hidden ref={playerRef} />
    </div>
  );
}
