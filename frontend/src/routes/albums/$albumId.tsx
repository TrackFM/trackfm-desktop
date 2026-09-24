import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { useShallow } from "zustand/shallow";
import { RevealTrackInExplorer } from "@services/internal/services/filesprovider";
import {
  ChevronLast,
  CornerUpRight,
  FolderOpen,
  Music2,
  Play,
  PlayIcon,
} from "lucide-react";
import { format, parseISO } from "date-fns";
import { useQuery } from "@tanstack/react-query";
import { GetAlbum } from "@services/internal/services/player";
import type { Track } from "@services/internal/lib/player";
import type { ReactElement } from "react";
import { usePlayer } from "@/stores/player";
import { Button } from "@/components/ui/button";
import Image from "@/components/ui/image";
import { cn, formatTime } from "@/lib/utils";
import MusicPlaying from "@/components/music-playing";
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuGroup,
  ContextMenuItem,
  ContextMenuLabel,
  ContextMenuSeparator,
  ContextMenuTrigger,
} from "@/components/ui/context-menu";
import { useLongPress } from "@/hooks/use-long-press";

export const Route = createFileRoute("/albums/$albumId")({
  params: {
    parse: (params) => ({
      albumId: z.coerce.number().parse(params.albumId),
    }),
  },
  component: RouteComponent,
});

// TODO split in components to avoid lot of rerenders
function RouteComponent() {
  const { albumId } = Route.useParams();
  const { devPlay, current, addToQueue, state } = usePlayer(
    useShallow((state) => ({
      current: state.current,
      playerServerUrl: state.playerServerUrl,
      devPlay: state.devPlay,
      addToQueue: state.addToQueue,
      state: state.state,
    })),
  );

  const { data: album } = useQuery({
    queryFn: () => GetAlbum(albumId),
    queryKey: [albumId, "tracks"],
  });

  const shuffleNext = useLongPress(
    () => addToQueue(album?.tracks ?? [], "next", false, true),
    1000,
  );

  if (!album) return null;

  return (
    <>
      <div className="relative shrink-0 -mt-15 overflow-y-clip -mx-3">
        <div
          className="bg-cover bg-position-[center_15%] border h-100 @xl/app-content:blur-3xl mask-[linear-gradient(to_bottom,black_0%,transparent_100%)]"
          style={{ backgroundImage: `url(${album.savedImage ?? album.image})` }}
        />
        <div className="gap-6 absolute bottom-12 hidden @xl/app-content:flex">
          <div className="size-64 ml-3 shrink-0">
            {album.savedImage || album.image ? (
              <Image
                src={album.savedImage ?? album.image}
                alt={album.title}
                className="rounded-md h-full"
              />
            ) : (
              <div className="h-full flex items-center bg-card/80 justify-center aspect-square shrink-0 rounded">
                <Music2 className="opacity-70 size-1/6" />
              </div>
            )}
          </div>

          <div className="flex flex-col gap-4">
            <div className="flex flex-col justify-end flex-1">
              <h1 className="font-bold line-clamp-2 text-5xl mb-1 leading-tight">
                {album.title}
              </h1>
              <h1 className="line-clamp-2 text-2xl mb-1">
                {album.artists?.map((a) => a.name).join(", ")}
              </h1>
              {album.tracks && (
                <p className="opacity-70">
                  {album.releaseDate
                    ? format(parseISO(album.releaseDate), "d MMM yyyy")
                    : "-"}{" "}
                  • {album.tracks.length} track
                  {album.tracks.length > 1 ? "s" : null} •{" "}
                  {formatTime(
                    album.tracks.reduce((a, b) => a + b.duration, 0) / 1000,
                  )}
                </p>
              )}
            </div>
            <div className="flex gap-2">
              <Button
                className="h-10 font-semibold max-w-38 w-full"
                onClick={() =>
                  addToQueue(album.tracks ?? [], "next", false, true)
                }
              >
                <Play fill="white" stroke="white" />
                Play
              </Button>
              <Button
                size="icon"
                variant="outline"
                className="size-10"
                {...shuffleNext}
              >
                <CornerUpRight />
              </Button>
              <Button size="icon" variant="outline" className="size-10">
                <ChevronLast />
              </Button>
            </div>
          </div>
        </div>

        <div className="flex absolute items-center gap-6 bottom-6 @xl/app-content:hidden ml-3">
          <div className="space-y-1">
            <Button
              className="size-16 rounded-full"
              size="icon-lg"
              onClick={() =>
                addToQueue(album.tracks ?? [], "next", false, true)
              }
            >
              <Play fill="white" stroke="white" className="size-8" />
            </Button>

            <div className="flex gap-2 justify-center">
              <Button
                size="icon-sm"
                variant="outline"
                className="rounded-full"
                {...shuffleNext}
              >
                <CornerUpRight />
              </Button>
              <Button size="icon-sm" variant="outline" className="rounded-full">
                <ChevronLast />
              </Button>
            </div>
          </div>

          <div className="space-y-px">
            <h3 className="text-4xl font-bold">{album.title}</h3>
            <h4 className="font-semibold opacity-70">
              {album.artists?.map((a) => a.name).join(", ")}
            </h4>
          </div>
        </div>
      </div>
      <table className="w-full border-separate border-spacing-y-2">
        <tbody>
          {album.tracks?.map((t) => (
            <SongContextMenu
              track={t}
              trigger={
                <tr
                  key={t.id}
                  className={cn(
                    "hover:cursor-pointer hover:bg-secondary data-popup-open:bg-secondary [&>td:first-child]:rounded-l-md [&>td:last-child]:rounded-r-md [&>td]:px-2 [&>td]:py-2.5 transition-colors duration-200",
                    current?.id == t.id && "text-primary",
                  )}
                  onClick={() => devPlay(t)}
                >
                  <td className="font-mono w-12">
                    {current?.id == t.id ? (
                      state === "playing" ? (
                        <MusicPlaying className="bg-primary" />
                      ) : (
                        <PlayIcon className="size-4 fill-primary stroke-primary" />
                      )
                    ) : (
                      t.pos
                    )}
                  </td>

                  <td>{t.title}</td>

                  <td>{t.artists?.map((a) => a.name).join(", ")}</td>

                  <td className="text-right pr-4 whitespace-nowrap">
                    {formatTime(t.duration / 1000)}
                  </td>
                </tr>
              }
            />
          ))}
        </tbody>
      </table>
      {album.tracks && (
        <p className="opacity-70 text-sm text-end block @xl/app-content:hidden">
          {album.releaseDate
            ? format(parseISO(album.releaseDate), "d MMM yyyy")
            : "-"}{" "}
          • {album.tracks.length} track{album.tracks.length > 1 ? "s" : null} •{" "}
          {formatTime(album.tracks.reduce((a, b) => a + b.duration, 0) / 1000)}
        </p>
      )}
    </>
  );
}

interface SongContextMenuProps {
  trigger: ReactElement;
  track: Track;
}

function SongContextMenu({ trigger, track }: SongContextMenuProps) {
  const reavealInExplorer = async () =>
    await RevealTrackInExplorer(track.source.uri);

  return (
    <ContextMenu>
      <ContextMenuTrigger render={trigger} />
      <ContextMenuContent>
        <ContextMenuGroup>
          <ContextMenuItem>
            <PlayIcon />
            Play
          </ContextMenuItem>
          <ContextMenuItem>
            <CornerUpRight /> Next
          </ContextMenuItem>
          <ContextMenuItem>
            <ChevronLast /> Last
          </ContextMenuItem>
        </ContextMenuGroup>
        <ContextMenuSeparator />
        <ContextMenuGroup>
          <ContextMenuLabel>Info</ContextMenuLabel>
          <ContextMenuItem onClick={reavealInExplorer}>
            <FolderOpen /> Reveal in file manager
          </ContextMenuItem>
        </ContextMenuGroup>
      </ContextMenuContent>
    </ContextMenu>
  );
}
