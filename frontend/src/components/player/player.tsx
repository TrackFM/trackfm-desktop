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
    <div className="@container/player border-border @xl/player:max-w-[75%] absolute bottom-3 left-3 right-3 pointer-events-auto bg-secondary border rounded-2xl grid grid-cols-[minmax(0,1fr)_minmax(15rem,28rem)_minmax(0,1fr)] gap-2 p-3 h-full max-h-22 @xl/player:mx-auto overflow-hidden overscroll-contain shadow-lg">
      <SongInfo />

      <PlayerControls />

      <VolumeControls />

      <audio hidden ref={playerRef} />
    </div>
  );
}
