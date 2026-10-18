import { ChevronDown, ChevronUp, Info, Music2 } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { useShallow } from "zustand/shallow";
import Image from "../ui/image";
import { Button } from "../ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "../ui/popover";
import { Tooltip, TooltipContent, TooltipTrigger } from "../ui/tooltip";
import { usePlayer } from "@/stores/player";
import { cn } from "@/lib/utils";
import { usePanels } from "@/stores/panels";

export default function SongInfo() {
  const togglePanel = usePanels((state) => state.togglePanel);
  const { song, toggleLargeCover, largeCover } = usePlayer(
    useShallow((state) => ({
      song: state.current,
      toggleLargeCover: state.toggleLargeCover,
      largeCover: state.largeCover,
    })),
  );

  return (
    <div className="flex gap-2.5 items-center overflow-hidden">
      <div
        className={cn(
          "relative group/image transition-[margin-left] duration-200",
          largeCover && "-ml-18.5",
        )}
      >
        <Image
          className="size-16 relative"
          src={song?.savedImage ?? song?.image ?? ""}
          alt={song?.title ?? "Cover"}
        >
          <Music2 className="opacity-70 size-5" />
        </Image>
        {!largeCover && (
          <>
            <Tooltip>
              <TooltipTrigger
                render={
                  <Button
                    variant="secondary"
                    size="icon-xs"
                    className="absolute top-1 right-1 group-hover/image:opacity-100 transition-opacity duration-200 opacity-0"
                    onClick={toggleLargeCover}
                  >
                    <ChevronUp />
                  </Button>
                }
              />
              <TooltipContent>Expand</TooltipContent>
            </Tooltip>
            <Tooltip>
              <TooltipTrigger
                render={
                  <Button
                    variant="secondary"
                    size="icon-xs"
                    className="absolute top-1 left-1 group-hover/image:opacity-100 transition-opacity duration-200 opacity-0"
                    onClick={() => togglePanel("song")}
                  >
                    <Info />
                  </Button>
                }
              />
              <TooltipContent>Infos</TooltipContent>
            </Tooltip>
          </>
        )}
      </div>
      {song ? (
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
      ) : (
        <h3 className="font-medium">No Song</h3>
      )}
    </div>
  );
}
