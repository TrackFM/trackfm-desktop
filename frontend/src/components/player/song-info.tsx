import { Music2 } from "lucide-react";
import { Link } from "@tanstack/react-router";
import Image from "../ui/image";
import { usePlayer } from "@/stores/player";
import { usePanels } from "@/stores/panels";

export default function SongInfo() {
  const song = usePlayer((state) => state.current);
  const togglePanel = usePanels((state) => state.togglePanel);

  return (
    <div className="flex gap-2.5 items-center">
      <Image
        className="size-16 hover:cursor-pointer group/image"
        imgClassname="group-hover/image:scale-110 transition-transform duration-250"
        src={song?.savedImage ?? song?.image ?? ""}
        alt={song?.title ?? "Cover"}
        onClick={() => togglePanel("song")}
      >
        <Music2 className="opacity-70 size-5" />
      </Image>
      {song && (
        <div className="min-w-0 flex-1">
          <Link
            className="hover:underline"
            to="/albums/$albumId"
            params={{ albumId: song.albumId }}
            search={{
              provider: song.source.type,
              sourceId: song.source.serverId,
              trackId: song.id,
            }}
          >
            <h3 className="font-medium truncate">{song.title}</h3>
          </Link>
          <p className="opacity-70 text-sm truncate">
            {song?.artists?.map((a) => a.name).join(", ")}
          </p>
          <Link
            className="hover:underline"
            to="/albums/$albumId"
            params={{ albumId: song.albumId }}
            search={{
              provider: song.source.type,
              sourceId: song.source.serverId,
            }}
          >
            <p className="opacity-70 text-sm truncate max-w-[calc(100%-2rem)]">
              {song.albumTitle}
            </p>
          </Link>
        </div>
      )}
    </div>
  );
}
