import { Music2 } from "lucide-react";
import Image from "../ui/image";
import { usePlayer } from "@/stores/player";

export default function SongInfo() {
  const song = usePlayer((state) => state.current);
  console.log(song);

  return (
    <div className="flex gap-2.5 items-center">
      <Image
        className="size-16"
        src={song?.savedImage ?? song?.image ?? ""}
        alt={song?.title ?? "Cover"}
      >
        <Music2 className="opacity-70 size-5" />
      </Image>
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
