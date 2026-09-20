import Image from "../ui/image";
import { usePlayer } from "@/stores/player";

export default function SongInfo() {
  const song = usePlayer((state) => state.current);

  return (
    <div className="flex gap-2.5 items-center">
      <Image
        className="h-16 aspect-square shrink-0 rounded-2xl"
        src={
          song?.img ?? "https://img.icons8.com/ios_filled/1200/music-album.jpg"
        }
        alt={song?.name ?? "Album cover"}
      />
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
