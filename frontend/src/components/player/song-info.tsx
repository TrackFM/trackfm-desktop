import { ChevronUp, Info, Music2 } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { useShallow } from "zustand/shallow";
import { Fragment, useEffect } from "react";
import Image from "../ui/image";
import { Button } from "../ui/button";
import { TooltipText } from "../ui/tooltip";
import { usePlayer } from "@/stores/player";
import { cn } from "@/lib/utils";
import { usePanels } from "@/stores/panels";

export default function SongInfo() {
  const { navPanel, togglePanel } = usePanels(
    useShallow((state) => ({
      navPanel: state.panels["nav"],
      togglePanel: state.togglePanel,
    })),
  );
  const { song, toggleLargeCover, largeCover, toggleFullscreen } = usePlayer(
    useShallow((state) => ({
      song: state.current,
      toggleLargeCover: state.toggleLargeCover,
      largeCover: state.largeCover,
      toggleFullscreen: state.toggleFullscreen,
    })),
  );

  useEffect(() => {
    if (!navPanel?.open && largeCover) toggleLargeCover();
  }, [navPanel, largeCover]);

  return (
    <div className="flex gap-2.5 items-center overflow-hidden">
      <div
        className={cn(
          "relative group/image transition-[margin-left] duration-200",
          largeCover && "-ml-18.5",
        )}
      >
        <Image
          className="size-16 relative hover:cursor-pointer"
          src={song?.savedImage || song?.image || ""}
          alt={song?.title || "Cover"}
          onClick={toggleFullscreen}
        >
          <Music2 className="opacity-70 size-5" />
        </Image>
        {!largeCover && (
          <>
            <TooltipText
              text="Expand"
              trigger={
                <Button
                  variant="secondary"
                  size="icon-xs"
                  className="absolute top-1 right-1 group-hover/image:opacity-100  disabled:opacity-0 disabled:group-hover/image:opacity-50 transition-opacity duration-200 opacity-0"
                  onClick={(e) => {
                    e.stopPropagation();
                    if (!navPanel?.open && !largeCover) togglePanel("nav");
                    toggleLargeCover();
                  }}
                >
                  <ChevronUp />
                </Button>
              }
            />
            <TooltipText
              text="Infos"
              trigger={
                <Button
                  variant="secondary"
                  size="icon-xs"
                  className="absolute top-1 left-1 group-hover/image:opacity-100 transition-opacity duration-200 opacity-0"
                  onClick={(e) => {
                    e.stopPropagation();
                    togglePanel("song");
                  }}
                >
                  <Info />
                </Button>
              }
            />
          </>
        )}
      </div>
      {song ? (
        <div className="min-w-0 flex-1">
          <Link
            className="block w-fit max-w-full hover:underline"
            to="/albums/$albumId"
            // TODO: album mbzreleasegroup
            params={{ albumId: song.albumId }}
            search={{
              trackId: song.id,
            }}
          >
            <h3 className="font-medium truncate">{song.title}</h3>
          </Link>
          {song.artists && song.artists.length > 0 && (
            <p className="opacity-70 text-sm truncate">
              {song.artists.map((a, i) => (
                <Fragment key={a.id}>
                  {i > 0 && ", "}
                  <Link
                    to="/artists/$artistId"
                    params={{ artistId: a.mbzid || a.id }}
                    className="hover:underline"
                  >
                    {a.name}
                  </Link>
                </Fragment>
              ))}
            </p>
          )}
          <Link
            className="block w-fit max-w-[calc(100%-2rem)] hover:underline"
            to="/albums/$albumId"
            params={{ albumId: song.albumId }}
          >
            <p className="opacity-70 text-sm truncate">{song.albumTitle}</p>
          </Link>
        </div>
      ) : (
        <h3 className="font-medium">No Song</h3>
      )}
    </div>
  );
}
