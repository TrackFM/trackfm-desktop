import { ChevronLast, CornerUpRight, Music2, Pause, Play } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { Fragment, memo } from "react";
import { format } from "date-fns";
import { Provider } from "@services/internal/lib/player";
import { useShallow } from "zustand/shallow";
import MusicPlaying from "./music-playing";
import Image from "./ui/image";
import { Button } from "./ui/button";
import SourceIcon from "./icons/source-icon";
import type {
  Album,
  Artist,
  Source,
  Track,
} from "@services/internal/lib/player";
import { usePlayer } from "@/stores/player";
import { cn } from "@/lib/utils";
import { useLongPress } from "@/hooks/use-long-press";
import { useSettings } from "@/stores/settings";

function ArtistLinks({ artists }: { artists?: Array<Artist> | null }) {
  return (
    <>
      {artists?.map((a, i) => (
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
    </>
  );
}

interface AlbumLinkProps {
  className?: string;
  album: Album;
  infoOnHover?: boolean;
  infoBelow?: boolean;
  hideFields?: Set<keyof Album>;
}

export const AlbumItem = memo(function AlbumLink({
  className,
  album,
  infoOnHover = false,
  infoBelow = true,
  hideFields = new Set(),
}: AlbumLinkProps) {
  const preferedSource = useSettings(
    (state) => state.settings.preferedMusicSource,
  );
  const { current, state, pause, addToQueue } = usePlayer(
    useShallow((state) => ({
      current: state.current,
      state: state.state,
      pause: state.pause,
      addToQueue: state.addToQueue,
    })),
  );

  const playableSource =
    album.source?.find((s) => s.id === preferedSource)?.id ??
    (album.source[0]?.id as string);

  const play = async () =>
    await addToQueue(
      {
        type: "album",
        id: album.mbzReleaseGroupId || album.id,
        srcId: playableSource,
      },
      "next",
      false,
      "all",
    );
  const shuffle = useLongPress(
    async () =>
      await addToQueue(
        {
          type: "album",
          id: album.mbzReleaseGroupId || album.id,
          srcId: playableSource,
        },
        "next",
        true,
        "all",
      ),
    1000,
  );

  const next = async () =>
    await addToQueue(
      {
        type: "album",
        id: album.mbzReleaseGroupId || album.id,
        srcId: playableSource,
      },
      "next",
    );
  const shuffleNext = useLongPress(
    async () =>
      await addToQueue(
        {
          type: "album",
          id: album.mbzReleaseGroupId || album.id,
          srcId: playableSource,
        },
        "next",
        true,
      ),
    1000,
  );

  const last = async () =>
    await addToQueue(
      {
        type: "album",
        id: album.mbzReleaseGroupId || album.id,
        srcId: playableSource,
      },
      "last",
    );
  const shuffleLast = useLongPress(
    async () =>
      await addToQueue(
        {
          type: "album",
          id: album.mbzReleaseGroupId || album.id,
          srcId: playableSource,
        },
        "last",
        true,
      ),
    1000,
  );

  const isCurrent = album.id === current?.albumId;

  return (
    <div className={cn("text-2xl block", className)}>
      <Link
        to="/albums/$albumId"
        params={{ albumId: album.mbzReleaseGroupId || album.id }}
        className="relative block aspect-square w-full group/album-item"
      >
        <Image
          src={album.savedImage || album.image}
          alt={album.title}
          className="size-full"
        >
          <Music2 className="opacity-70 size-1/6" />
        </Image>

        {isCurrent && state === "playing" && (
          <Button
            size="icon-lg"
            className="size-12 rounded-full absolute bottom-4.5 right-3"
          >
            <MusicPlaying />
          </Button>
        )}

        <div className="absolute flex flex-col justify-between p-3 inset-0 bg-background/60 opacity-0 group-hover/album-item:opacity-100 transition-opacity duration-200 backdrop-blur-[2.5px] rounded-2xl">
          <SourceBadge source={album.source as Array<Source>} />

          {infoOnHover && (
            <div className="w-full">
              {!hideFields.has("title") && (
                <h4 className="text-xl font-semibold line-clamp-2 whitespace-break-spaces">
                  {album.title}
                </h4>
              )}
              {!hideFields.has("artists") && (
                <p className="text-sm opacity-80 truncate">
                  {album.artists?.map((a) => a.name).join(", ")}
                </p>
              )}
              {!hideFields.has("releaseDate") && album.releaseDate && (
                <p className="text-xs opacity-70">
                  {format(album.releaseDate, "yyyy")}
                </p>
              )}
            </div>
          )}
          {isCurrent && state === "playing" ? (
            <Button
              size="icon-lg"
              className="size-12 rounded-full absolute bottom-4.5 right-3"
              press="scale"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                pause();
              }}
            >
              <Pause fill="white" stroke="white" className="size-6" />
            </Button>
          ) : (
            <div className="ml-auto mt-auto">
              <div className="flex gap-1 items-center">
                <div className="flex flex-col gap-1 justify-center">
                  <Button
                    size="icon-sm"
                    variant="outline"
                    className="rounded-full"
                    press="scale"
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      next();
                    }}
                    {...shuffleNext}
                  >
                    <CornerUpRight />
                  </Button>
                  <Button
                    size="icon-sm"
                    variant="outline"
                    className="rounded-full"
                    press="scale"
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      last();
                    }}
                    {...shuffleLast}
                  >
                    <ChevronLast />
                  </Button>
                </div>
                <Button
                  className="size-12 rounded-full"
                  size="icon-lg"
                  press="scale"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    play();
                  }}
                  {...shuffle}
                >
                  <Play fill="white" stroke="white" className="size-6" />
                </Button>
              </div>
            </div>
          )}
        </div>
      </Link>

      {infoBelow && (
        <div className="space-y-1 pt-2">
          {!hideFields.has("title") && (
            <p className="text-lg truncate leading-tight">
              <Link
                to="/albums/$albumId"
                params={{ albumId: album.mbzReleaseGroupId || album.id }}
                className="hover:underline"
              >
                {album.title}
              </Link>
            </p>
          )}
          {!hideFields.has("artists") && (
            <p className="text-sm truncate opacity-70">
              <ArtistLinks artists={album.artists} />
            </p>
          )}
          {!hideFields.has("releaseDate") && album.releaseDate && (
            <p className="text-xs line-clamp-1 opacity-70">
              {format(album.releaseDate, "yyyy")}
            </p>
          )}
        </div>
      )}
    </div>
  );
});

interface TrackItemProps extends Omit<AlbumLinkProps, "album"> {
  track: Track;
}

export const TrackItem = memo(function TrackLink({
  className,
  track,
  infoOnHover = false,
  infoBelow = true,
  hideFields = new Set(),
}: TrackItemProps) {
  const { current, pause, state } = usePlayer(
    useShallow((state) => ({
      current: state.current,
      pause: state.pause,
      state: state.state,
    })),
  );
  const addToQueue = usePlayer((state) => state.addToQueue);

  const play = async () =>
    await addToQueue({ type: "tracks", tracks: [track] }, "next", false, "all");
  const shuffle = useLongPress(
    async () =>
      await addToQueue(
        { type: "tracks", tracks: [track] },
        "next",
        true,
        "all",
      ),
    1000,
  );

  const next = async () =>
    await addToQueue({ type: "tracks", tracks: [track] }, "next");
  const shuffleNext = useLongPress(
    async () =>
      await addToQueue({ type: "tracks", tracks: [track] }, "next", true),
    1000,
  );

  const last = async () =>
    await addToQueue({ type: "tracks", tracks: [track] }, "last");
  const shuffleLast = useLongPress(
    async () =>
      await addToQueue({ type: "tracks", tracks: [track] }, "last", true),
    1000,
  );

  const isCurrent = track.id === current?.id;

  return (
    <div className={cn("text-2xl block", className)}>
      <Link
        to="/albums/$albumId"
        params={{ albumId: track.albumId }}
        search={{ trackId: track.id }}
        className="relative block aspect-square w-full group/track-item"
      >
        <Image
          src={track.savedImage || track.image}
          alt={track.title}
          className="size-full"
        >
          <Music2 className="opacity-70 size-1/6" />
        </Image>

        {isCurrent && state === "playing" && (
          <Button
            size="icon-lg"
            className="size-12 rounded-full absolute bottom-4.5 right-3"
          >
            <MusicPlaying />
          </Button>
        )}

        <div className="absolute flex flex-col justify-between p-3 inset-0 bg-background/60 opacity-0 group-hover/track-item:opacity-100 transition-opacity duration-200 backdrop-blur-[2.5px] rounded-2xl">
          <SourceBadge source={track.source} />

          {infoOnHover && (
            <div className="w-full">
              {!hideFields.has("title") && (
                <h4 className="text-xl font-semibold line-clamp-2 whitespace-break-spaces">
                  {track.title}
                </h4>
              )}
              {!hideFields.has("artists") && (
                <p className="text-sm opacity-80 truncate">
                  {track.artists?.map((a) => a.name).join(", ")}
                </p>
              )}
            </div>
          )}

          {isCurrent && state === "playing" ? (
            <Button
              size="icon-lg"
              className="size-12 rounded-full absolute bottom-4.5 right-3"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                pause();
              }}
            >
              <Pause fill="white" stroke="white" className="size-6" />
            </Button>
          ) : (
            <div className="ml-auto mt-auto">
              <div className="flex gap-1 items-center">
                <div className="flex flex-col gap-1 justify-center">
                  <Button
                    size="icon-sm"
                    variant="outline"
                    className="rounded-full"
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      next();
                    }}
                    {...shuffleNext}
                  >
                    <CornerUpRight />
                  </Button>
                  <Button
                    size="icon-sm"
                    variant="outline"
                    className="rounded-full"
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      last();
                    }}
                    {...shuffleLast}
                  >
                    <ChevronLast />
                  </Button>
                </div>
                <Button
                  className="size-12 rounded-full"
                  size="icon-lg"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    play();
                  }}
                  {...shuffle}
                >
                  <Play fill="white" stroke="white" className="size-6" />
                </Button>
              </div>
            </div>
          )}
        </div>
      </Link>

      {infoBelow && (
        <div className="space-y-1 pt-2">
          {!hideFields.has("title") && (
            <p className="text-lg truncate leading-tight">
              <Link
                to="/albums/$albumId"
                params={{ albumId: track.albumId }}
                search={{ trackId: track.id }}
                className="hover:underline"
              >
                {track.title}
              </Link>
            </p>
          )}
          {!hideFields.has("artists") && (
            <p className="text-sm truncate opacity-70">
              <ArtistLinks artists={track.artists} />
            </p>
          )}
        </div>
      )}
    </div>
  );
});

interface SourceBadgeProps {
  source: Array<Source> | Source;
}

function SourceBadge({ source }: SourceBadgeProps) {
  const configured = useSettings((state) => state.settings.sources);
  const list = Array.isArray(source) ? source : [source];

  if (list.length === 0) return null;

  const single = list.length === 1 ? list[0] : null;

  return (
    <div
      className={cn(
        "flex items-center bg-secondary py-1.75 px-3 border rounded-4xl max-w-full w-fit",
        single ? "gap-2" : "gap-1",
      )}
    >
      <p className="text-xs opacity-70">from</p>
      {single ? (
        <div className="flex items-center gap-1 min-w-0">
          <SourceIcon type={single.type} className="size-4" />
          <p className="text-sm truncate min-w-0">
            {configured?.find((s) => s.id === single.id)?.name ?? single.id}
          </p>
        </div>
      ) : (
        <>
          <p className="text-xs font-semibold">{list.length}</p>
          <p className="text-xs opacity-70">sources</p>
        </>
      )}
    </div>
  );
}
