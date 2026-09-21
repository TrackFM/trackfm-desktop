import { Music2 } from "lucide-react";
import Image from "../ui/image";
import { usePlayer } from "@/stores/player";

export default function SongInfo() {
  const song = usePlayer((state) => state.current);

  return (
    <div className="flex gap-2.5 items-center">
      {song?.img ? (
        <Image
          className="h-16 aspect-square shrink-0 rounded-2xl"
          src={song.img}
          alt={song.name}
        />
      ) : (
        <div className="h-16 flex items-center bg-card/80 justify-center aspect-square shrink-0 rounded-2xl">
          <Music2 className="opacity-70 size-5" />
        </div>
      )}
      <div className="min-w-0 flex-1">
        <h3 className="truncate font-medium">{song?.name}</h3>
        <p className="opacity-70 text-sm truncate">
          {song?.artist.split(",").join(", ")}
        </p>
        <p className="opacity-70 text-sm truncate max-w-[calc(100%-2rem)]">
          {song?.album}
        </p>
      </div>
    </div>
  );
}
