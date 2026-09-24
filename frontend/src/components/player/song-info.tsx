import { Music2 } from "lucide-react";
import Image from "../ui/image";
import { usePlayer } from "@/stores/player";

export default function SongInfo() {
  const song = usePlayer((state) => state.current);

  return (
    <div className="flex gap-2.5 items-center">
      {song?.image || song?.savedImage ? (
        <Image
          className="h-16 aspect-square shrink-0 rounded-2xl"
          src={song.savedImage ?? song.image}
          alt={song.title}
        />
      ) : (
        <div className="h-16 flex items-center bg-card/80 justify-center aspect-square shrink-0 rounded-2xl">
          <Music2 className="opacity-70 size-5" />
        </div>
      )}
      <div className="min-w-0 flex-1">
        <h3 className="truncate font-medium">{song?.title}</h3>
        <p className="opacity-70 text-sm truncate">
          {song?.artists?.map((a) => a.name).join(", ")}
        </p>
        <p className="opacity-70 text-sm truncate max-w-[calc(100%-2rem)]">
          {song?.albumTitle}
        </p>
      </div>
    </div>
  );
}
