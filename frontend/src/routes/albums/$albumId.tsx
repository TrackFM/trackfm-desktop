import { stat } from "node:fs";
import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { useShallow } from "zustand/shallow";
import {
  GetAlbumTracks,
  RevealTrackInExplorer,
} from "@services/internal/services/filesprovider";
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
import type { GetTracksFromAlbumRow } from "@services/db/generated";
import type { ReactElement } from "react";
import type { Song } from "@/stores/player";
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

function RouteComponent() {
  const { albumId } = Route.useParams();
  const { playerServerUrl, devPlay, current, addToQueue, state } = usePlayer(
    useShallow((state) => ({
      current: state.current,
      playerServerUrl: state.playerServerUrl,
      devPlay: state.devPlay,
      addToQueue: state.addToQueue,
      state: state.state,
    })),
  );

  const { data: tracks } = useQuery({
    queryFn: () => GetAlbumTracks(albumId),
    queryKey: [albumId, "tracks"],
  });

  const shuffleNext = useLongPress(
    () =>
      addToQueue(
        tracks?.map((t) => ({
          album: t.album_title,
          artist: t.track_artist_names,
          name: t.track_title,
          url: playerServerUrl + "/audio/" + t.track_id,
          img: coverUrl,
          duration: t.track_duration_ms,
        })) as Array<Song>,
        "next",
        true,
      ),
    1000,
  );

  const firstElt = tracks?.[0];

  const coverUrl = firstElt?.album_saved_cover
    ? `${playerServerUrl}/image/${firstElt.album_saved_cover}`
    : firstElt?.album_cover_url;

  return (
    <>
      {firstElt && (
        <div className="relative shrink-0 -mt-15 overflow-y-clip -mx-3">
          <div
            className="bg-cover bg-position-[center_15%] border h-100 @xl/app-content:blur-3xl mask-[linear-gradient(to_bottom,black_0%,transparent_100%)]"
            style={{ backgroundImage: `url(${coverUrl})` }}
          />
          <div className="gap-6 absolute bottom-12 hidden @xl/app-content:flex">
            <div className="size-64 ml-3 shrink-0">
              {coverUrl ? (
                <Image
                  src={coverUrl}
                  alt={firstElt.album_title}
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
                  {firstElt.album_title}
                </h1>
                <h1 className="line-clamp-2 text-2xl mb-1">
                  {firstElt.album_artist_names}
                </h1>
                <p className="opacity-70">
                  {firstElt.album_released_date
                    ? format(
                        parseISO(firstElt.album_released_date),
                        "d MMM yyyy",
                      )
                    : "-"}{" "}
                  • {tracks.length} track{tracks.length > 1 ? "s" : null} •{" "}
                  {formatTime(
                    tracks.reduce((a, b) => a + b.track_duration_ms, 0) / 1000,
                  )}
                </p>
              </div>
              <div className="flex gap-2">
                <Button
                  className="h-10 font-semibold max-w-38 w-full"
                  onClick={() =>
                    addToQueue(
                      tracks.map((t) => ({
                        album: t.album_title,
                        artist: t.track_artist_names,
                        name: t.track_title,
                        url: playerServerUrl + "/audio/" + t.track_id,
                        img: coverUrl,
                        duration: t.track_duration_ms,
                      })),
                      "next",
                    )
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
            <Button className="size-16 rounded-full" size="icon-lg">
              <Play fill="white" stroke="white" className="size-8" />
            </Button>

            <div className="space-y-px">
              <h3 className="text-2xl font-bold">{firstElt.album_title}</h3>
              <h4 className="font-semibold opacity-70">
                {firstElt.album_artist_names.split(",").join(", ")}
              </h4>
            </div>
          </div>
        </div>
      )}
      <table className="w-full border-separate border-spacing-y-2">
        <tbody>
          {tracks?.map((t) => (
            <SongContextMenu
              track={t}
              trigger={
                <tr
                  key={t.track_id}
                  className={cn(
                    "hover:cursor-pointer hover:bg-secondary data-popup-open:bg-secondary [&>td:first-child]:rounded-l-md [&>td:last-child]:rounded-r-md [&>td]:px-2 [&>td]:py-2.5 transition-colors duration-200",
                    current?.name == t.track_title && "text-primary",
                  )}
                  onClick={() =>
                    devPlay({
                      album: t.album_title,
                      artist: t.album_artist_names.split(",").join(", "),
                      img: coverUrl,
                      name: t.track_title,
                      duration: t.track_duration_ms,
                      url: playerServerUrl + "/audio/" + t.track_id,
                    })
                  }
                >
                  <td className="font-mono w-12">
                    {current?.name == t.track_title ? (
                      state === "playing" ? (
                        <MusicPlaying className="bg-primary" />
                      ) : (
                        <PlayIcon className="size-4 fill-primary stroke-primary" />
                      )
                    ) : (
                      t.track_track_no
                    )}
                  </td>

                  <td>{t.track_title}</td>

                  <td>{t.album_artist_names.split(",").join(", ")}</td>

                  <td className="text-right pr-4 whitespace-nowrap">
                    {formatTime(t.track_duration_ms / 1000)}
                  </td>
                </tr>
              }
            />
          ))}
        </tbody>
      </table>
      {firstElt && (
        <p className="opacity-70 text-sm text-end block @xl/app-content:hidden">
          {firstElt.album_released_date
            ? format(parseISO(firstElt.album_released_date), "d MMM yyyy")
            : "-"}{" "}
          • {tracks.length} track{tracks.length > 1 ? "s" : null} •{" "}
          {formatTime(
            tracks.reduce((a, b) => a + b.track_duration_ms, 0) / 1000,
          )}
        </p>
      )}
    </>
  );
}

interface SongContextMenuProps {
  trigger: ReactElement;
  track: GetTracksFromAlbumRow;
}

function SongContextMenu({ trigger, track }: SongContextMenuProps) {
  const reavealInExplorer = async () =>
    await RevealTrackInExplorer(track.track_path);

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
