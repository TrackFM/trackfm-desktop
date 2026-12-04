import { Link, createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { useShallow } from "zustand/shallow";
import { RevealInExplorer } from "@services/internal/services/filesprovider";
import {
  ChevronLast,
  CornerUpRight,
  FolderOpen,
  Music2,
  PenLine,
  Play,
  PlayIcon,
  UserRound,
} from "lucide-react";
import { format, parseISO } from "date-fns";
import { useQuery } from "@tanstack/react-query";
import { GetArtistAlbums } from "@services/internal/services/player";
import { Provider } from "@services/internal/lib/player";
import { Fragment, useEffect, useState } from "react";
import type { ReactElement } from "react";
import type { Artist, Track } from "@services/internal/lib/player";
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
  ContextMenuSeparator,
  ContextMenuTrigger,
} from "@/components/ui/context-menu";
import { useLongPress } from "@/hooks/use-long-press";
import ItemCarousel, {
  AlbumItemComponent,
  ItemCarouselLoading,
} from "@/components/item-carousel";
import { AlbumItem } from "@/components/album-item";
import { TooltipText } from "@/components/ui/tooltip";
import Loader from "@/components/icons/loader";
import SourceSelector from "@/components/source-selector";
import { useTracksQuery } from "@/queries/tracks";
import { Skeleton } from "@/components/ui/skeleton";
import { useAlbumQuery } from "@/queries/albums";

export const Route = createFileRoute("/albums/$albumId")({
  validateSearch: z.object({
    trackId: z.string().optional(),
  }),
  component: RouteComponent,
});

function RouteComponent() {
  const { albumId } = Route.useParams();

  const { data: album, isPending } = useAlbumQuery(albumId);

  const [source, setSource] = useState("");

  return (
    <>
      {!isPending && album && (
        <div className="relative shrink-0 -mt-15 overflow-y-clip -mx-3">
          <div className="h-100 mask-[linear-gradient(to_bottom,black_10%,rgb(0_0_0/0.8)_40%,rgb(0_0_0/0.35)_70%,rgb(0_0_0/0.1)_88%,transparent_100%)]">
            <div
              className="h-full bg-cover bg-position-[center_15%] @xl/app-content:blur-md"
              style={{
                backgroundImage: `url(${album.savedImage || album.image})`,
              }}
            />
          </div>
          <div className="gap-6 absolute bottom-12 hidden @xl/app-content:flex">
            <Image
              src={album.savedImage || album.image}
              alt={album.title}
              className="size-64 ml-3"
            >
              <Music2 className="opacity-70 size-1/6" />
            </Image>

            <div className="flex flex-col gap-4">
              <div className="flex flex-col justify-end flex-1 gap-2">
                <h1 className="font-bold line-clamp-2 text-5xl mb-1 leading-tight">
                  {album.title}
                </h1>
                <div className="flex items-center gap-3">
                  {album.artists?.map((a) => (
                    <Link
                      to="/artists/$artistId"
                      params={{ artistId: a.mbzid || a.id }}
                      className="hover:underline inline-flex items-center gap-2"
                    >
                      <Image
                        className="size-6 rounded-full"
                        src={a.savedPrimary || (a.primaryUrl as string)}
                        alt=""
                      >
                        <UserRound className="size-3 opacity-70" />
                      </Image>
                      <h4 className="font-semibold opacity-70">{a.name}</h4>
                    </Link>
                  ))}
                </div>
                <AlbumInfo sourceId={source} />
              </div>
              <PlayButtons sourceId={source} />
            </div>
          </div>

          <div className="flex absolute items-center gap-6 bottom-6 @xl/app-content:hidden ml-3">
            <PlayButtons sourceId={source} variant="mini" />

            <div className="space-y-3">
              <h3 className="text-4xl font-bold">{album.title}</h3>
              <div className="flex items-center gap-3">
                {album.artists?.map((a) => (
                  <Link
                    to="/artists/$artistId"
                    params={{ artistId: a.mbzid || a.id }}
                    className="hover:underline inline-flex items-center gap-2"
                  >
                    <Image
                      className="size-6 rounded-full"
                      src={a.savedPrimary || (a.primaryUrl as string)}
                      alt=""
                    >
                      <UserRound className="size-3 opacity-70" />
                    </Image>
                    <h4 className="font-semibold opacity-70">{a.name}</h4>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {isPending && <AlbumDataSkeleton />}

      {isPending ? (
        <Skeleton className="h-8 w-22" />
      ) : (
        <SourceSelector
          sources={album?.source ?? []}
          onChange={(v) => setSource(v.id)}
        />
      )}

      <TracksTable albumId={albumId} sourceId={source} />

      <AlbumInfo
        sourceId={source}
        className="text-sm text-end block @xl/app-content:hidden mt-8"
      />

      <div className="w-full mt-12">
        {album?.artists?.map((a) => (
          <MoreFromArtistCarousel
            artist={a}
            excludedAlbumId={album.mbzReleaseGroupId || album.id}
          />
        ))}
      </div>

      {/* <pre>{JSON.stringify(album, null, 2)}</pre> */}
    </>
  );
}

function AlbumDataSkeleton() {
  return (
    <div className="relative shrink-0 -mt-15 overflow-y-clip -mx-3">
      <div className="h-100 mask-[linear-gradient(to_bottom,black_10%,rgb(0_0_0/0.8)_40%,rgb(0_0_0/0.35)_70%,rgb(0_0_0/0.1)_88%,transparent_100%)]">
        <Skeleton className="h-full @xl/app-content:blur-md" />
      </div>
      <div className="gap-6 absolute bottom-12 hidden @xl/app-content:flex">
        <Skeleton className="size-64 ml-3 rounded-2xl" />

        <div className="flex flex-col gap-4">
          <div className="flex flex-col justify-end flex-1 gap-2">
            <Skeleton className="h-11.5 w-95" />

            <Skeleton className="w-32 h-6" />

            <AlbumInfo sourceId={""} />
          </div>

          <PlayButtons sourceId={""} />
        </div>
      </div>

      <div className="flex absolute items-center gap-6 bottom-6 @xl/app-content:hidden ml-3">
        <PlayButtons sourceId={""} variant="mini" />

        <div className="space-y-3">
          <Skeleton className="size-64 ml-3" />
          <Skeleton className="w-32 h-6" />
        </div>
      </div>
    </div>
  );
}

interface PlayButtonProps {
  sourceId: string;
  variant?: "mini" | "full";
}

function PlayButtons({ sourceId, variant = "full" }: PlayButtonProps) {
  const { albumId } = Route.useParams();

  const { data: tracks, isPending } = useTracksQuery(sourceId, albumId);

  const addToQueue = usePlayer((state) => state.addToQueue);

  const play = async () =>
    await addToQueue(
      { type: "tracks", tracks: tracks as Array<Track> },
      "next",
      false,
      "all",
    );
  const shuffle = useLongPress(
    async () =>
      await addToQueue(
        { type: "tracks", tracks: tracks as Array<Track> },
        "next",
        true,
        "all",
      ),
    1000,
  );

  const next = async () =>
    await addToQueue(
      { type: "tracks", tracks: tracks as Array<Track> },
      "next",
    );
  const shuffleNext = useLongPress(
    async () =>
      await addToQueue(
        { type: "tracks", tracks: tracks as Array<Track> },
        "next",
        true,
      ),
    1000,
  );

  const last = async () =>
    await addToQueue(
      { type: "tracks", tracks: tracks as Array<Track> },
      "last",
    );
  const shuffleLast = useLongPress(
    async () =>
      await addToQueue(
        { type: "tracks", tracks: tracks as Array<Track> },
        "last",
        true,
      ),
    1000,
  );

  return variant === "full" ? (
    <div className="flex gap-2">
      <TooltipText
        text="Play (Hold to shuffle)"
        trigger={
          <Button
            className="h-10 font-semibold max-w-38 w-full"
            disabled={isPending}
            onClick={play}
            {...shuffle}
          >
            <Play fill="white" stroke="white" />
            Play
          </Button>
        }
      />
      <TooltipText
        text="Next (Hold to shuffle)"
        trigger={
          <Button
            size="icon"
            variant="outline"
            className="size-10"
            onClick={next}
            disabled={isPending}
            {...shuffleNext}
          >
            <CornerUpRight />
          </Button>
        }
      />
      <TooltipText
        text="Last (Hold to shuffle)"
        trigger={
          <Button
            size="icon"
            variant="outline"
            className="size-10"
            onClick={last}
            disabled={isPending}
            {...shuffleLast}
          >
            <ChevronLast />
          </Button>
        }
      />
    </div>
  ) : (
    <div className="space-y-1">
      <Button
        className="size-16 rounded-full"
        size="icon-lg"
        onClick={play}
        disabled={isPending}
        {...shuffle}
      >
        <Play fill="white" stroke="white" className="size-8" />
      </Button>

      <div className="flex gap-2 justify-center">
        <Button
          size="icon-sm"
          variant="outline"
          className="rounded-full"
          onClick={next}
          {...shuffleNext}
        >
          <CornerUpRight />
        </Button>
        <Button
          size="icon-sm"
          variant="outline"
          className="rounded-full"
          onClick={last}
          disabled={isPending}
          {...shuffleLast}
        >
          <ChevronLast />
        </Button>
      </div>
    </div>
  );
}

interface TracksTableProps {
  sourceId: string;
  albumId: string;
}

function TracksTable({ sourceId, albumId }: TracksTableProps) {
  const { trackId } = Route.useSearch();
  // TODO: sourceid param ? so when trackid we can highlight the correct one ?
  const [highlight, setHighlight] = useState<boolean>(Boolean(trackId));

  const { current, state, play } = usePlayer(
    useShallow((state) => ({
      current: state.current,
      play: state.play,
      state: state.state,
    })),
  );

  const { data = [], isPending } = useTracksQuery(sourceId, albumId);

  useEffect(() => {
    if (!trackId) {
      setHighlight(false);
      return;
    }

    setHighlight(true);
    const timeout = setTimeout(() => setHighlight(false), 2500);

    return () => clearTimeout(timeout);
  }, [trackId]);

  if (isPending) return <TracksTableSkeleton />;

  return (
    <table className="w-full border-separate border-spacing-y-2">
      <tbody>
        {data?.map((t) => (
          <SongContextMenu
            track={t}
            trigger={
              <tr
                key={t.id}
                className={cn(
                  "hover:cursor-pointer hover:bg-secondary data-popup-open:bg-secondary [&>td:first-child]:rounded-l-md [&>td:last-child]:rounded-r-md [&>td]:px-2 [&>td]:py-2.5 transition-colors duration-200",
                  current?.id == t.id && "text-primary",
                  trackId === t.id && highlight && "bg-secondary",
                )}
                onClick={() => play(t)}
              >
                <td className="font-mono w-12">
                  {current?.id == t.id ? (
                    state === "playing" ? (
                      <MusicPlaying className="bg-primary" />
                    ) : state === "loading" ? (
                      <Loader className="size-5 fill-primary" />
                    ) : (
                      <PlayIcon className="size-4 fill-primary stroke-primary" />
                    )
                  ) : (
                    t.pos
                  )}
                </td>

                <td>{t.title}</td>

                <td>
                  {t.artists?.map((a, i) => (
                    <Fragment key={a.id}>
                      {i > 0 && ", "}
                      <Link
                        to="/artists/$artistId"
                        params={{ artistId: a.mbzid || a.id }}
                        className="hover:underline"
                        onClick={(e) => e.stopPropagation()}
                      >
                        {a.name}
                      </Link>
                    </Fragment>
                  ))}
                </td>

                <td className="text-right pr-4 whitespace-nowrap">
                  {formatTime(t.duration / 1000)}
                </td>
              </tr>
            }
          />
        ))}
      </tbody>
    </table>
  );
}

function TracksTableSkeleton() {
  return (
    <table className="w-full table-fixed border-separate border-spacing-y-2">
      <tbody>
        {Array.from({ length: 12 }).map((_, i) => (
          <tr
            key={i}
            className="h-11 [&>td]:first-child:rounded-l-md [&>td]:last-child:rounded-r-md [&>td]:px-2 [&>td]:py-2.5"
          >
            <td className="w-12">
              <Skeleton className="h-6 w-5" />
            </td>

            <td className="w-[79%]">
              <Skeleton className="h-4.5 w-1/3 min-w-24" />
            </td>

            <td className="w-41">
              <Skeleton className="h-4 w-20" />
            </td>

            <td className="w-20 text-right pr-4">
              <Skeleton className="h-4 w-10 ml-auto" />
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

interface AlbumInfoProps {
  sourceId: string;
  className?: string;
}

function AlbumInfo({ sourceId, className }: AlbumInfoProps) {
  const { albumId } = Route.useParams();

  const { data: album, isPending: isPendingAlbum } = useAlbumQuery(albumId);
  const { data: tracks = [], isPending: isPendingTracks } = useTracksQuery(
    sourceId,
    albumId,
  );

  return (
    <p className={cn("opacity-70 flex items-center gap-1", className)}>
      {/* TODO: queryAlbums to display on pending and not if present */}
      {isPendingAlbum && (
        <>
          <Skeleton className="h-4 w-24" /> •
        </>
      )}
      {!isPendingAlbum && album && album.releaseDate && (
        <span>{format(parseISO(album.releaseDate), "d MMM yyyy")} • </span>
      )}
      {isPendingTracks && (
        <span className="flex items-center gap-1">
          <Skeleton className="h-4 w-16" />
          <span>•</span>
          <Skeleton className="h-4 w-14" />
        </span>
      )}
      {!isPendingTracks && (
        <span>
          {tracks.length} track{tracks.length > 1 ? "s" : ""} •{" "}
          {formatTime(tracks.reduce((a, b) => a + b.duration, 0) / 1000)}
        </span>
      )}
    </p>
  );
}

interface SongContextMenuProps {
  trigger: ReactElement;
  track: Track;
}

function SongContextMenu({ trigger, track }: SongContextMenuProps) {
  const reavealInExplorer = async () =>
    await RevealInExplorer(track.source.uri as string);

  return (
    <ContextMenu>
      <ContextMenuTrigger render={trigger} />
      <ContextMenuContent>
        <div className="flex px-1.5 py-1 gap-2 items-center max-w-48">
          <Image
            src={track.savedImage || track.image}
            alt={track.title}
            className="size-12 rounded-md"
          >
            <Music2 className="opacity-70 size-5" />
          </Image>

          <h3 className="font-medium text-sm line-clamp-2">{track.title}</h3>
        </div>

        <ContextMenuSeparator />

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

        {track.source.type === Provider.Files && (
          <>
            <ContextMenuSeparator />
            <ContextMenuGroup>
              <ContextMenuItem>
                <PenLine /> Edit Metadata
              </ContextMenuItem>

              <ContextMenuItem onClick={reavealInExplorer}>
                <FolderOpen /> Reveal in file manager
              </ContextMenuItem>
            </ContextMenuGroup>
          </>
        )}
      </ContextMenuContent>
    </ContextMenu>
  );
}

interface MoreFromArtistCarouselProps {
  excludedAlbumId?: string;
  artist: Artist;
}

function MoreFromArtistCarousel({
  artist,
  excludedAlbumId = "",
}: MoreFromArtistCarouselProps) {
  const { data: albums, isPending } = useQuery({
    queryKey: ["artist-albums", artist.id, excludedAlbumId],
    queryFn: () => GetArtistAlbums(artist.mbzid as string, excludedAlbumId),
  });

  const items = albums ?? [];

  if (albums?.length === 0) return null;

  if (isPending)
    return <ItemCarouselLoading title={`More from ${artist.name}`} />;

  return (
    <ItemCarousel
      heading={
        <div className="flex items-center text-2xl font-semibold gap-2">
          More from{" "}
          {/* <span className="inline-flex items-center gap-1">
            <Image
              className="size-6 rounded-full"
              src={artist.saved_primary ?? artist.primary_url ?? ""}
              alt=""
            >
              <UserRound className="size-3 opacity-70" />
            </Image> */}
          {artist.name}
          {/* </span> */}
        </div>
      }
      className="-mr-3 h-68 hide-scrollbar overflow-y-hidden"
      components={{ Item: AlbumItemComponent }}
      data={items}
      totalCount={items.length}
      computeItemKey={(_, album) => album.id}
      defaultItemHeight={204}
      itemContent={(_, album) => (
        <AlbumItem
          album={album}
          hideFields={new Set(["artists"])}
          className="size-48"
        />
      )}
    />
  );
}
