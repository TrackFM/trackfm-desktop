import { ChevronLast, CornerUpRight, Music2, Play } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { memo } from "react";
import { format } from "date-fns";
import MusicPlaying from "./music-playing";
import Image from "./ui/image";
import { Button } from "./ui/button";
import type { Album } from "@services/internal/lib/player";
import { usePlayer } from "@/stores/player";
import { cn } from "@/lib/utils";
import { useLongPress } from "@/hooks/use-long-press";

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
  const current = usePlayer((state) => state.current);
  const addToQueue = usePlayer((state) => state.addToQueue);

  const play = async () =>
    await addToQueue(
      { type: "album", id: album.id, provider: album.source.type },
      "next",
      false,
      "all",
    );
  const shuffle = useLongPress(
    async () =>
      await addToQueue(
        { type: "album", id: album.id, provider: album.source.type },

        "next",
        true,
        "all",
      ),
    1000,
  );

  const next = async () =>
    await addToQueue(
      { type: "album", id: album.id, provider: album.source.type },
      "next",
    );
  const shuffleNext = useLongPress(
    async () =>
      await addToQueue(
        { type: "album", id: album.id, provider: album.source.type },

        "next",
        true,
      ),
    1000,
  );

  const last = async () =>
    await addToQueue(
      { type: "album", id: album.id, provider: album.source.type },
      "last",
    );
  const shuffleLast = useLongPress(
    async () =>
      await addToQueue(
        { type: "album", id: album.id, provider: album.source.type },
        "last",
        true,
      ),
    1000,
  );

  return (
    <Link
      to="/albums/$albumId"
      className={cn(
        "text-2xl block space-y-2 group/album-link group/album-link",
        className,
      )}
      params={{ albumId: album.id }}
      search={{ provider: album.source.type }}
    >
      <div className="relative aspect-square w-full">
        <Image
          src={album.savedImage ?? album.image}
          alt={album.title}
          className="size-full"
        >
          <Music2 className="opacity-70 size-1/6" />
        </Image>

        {album.id === current?.albumId && (
          <Button
            size="icon-lg"
            className="rounded-full absolute bottom-3 right-3"
          >
            <MusicPlaying />
          </Button>
        )}

        <div className="absolute flex flex-col justify-between p-3 inset-0 bg-background/60 opacity-0 group-hover/album-link:opacity-100 transition-opacity duration-200 backdrop-blur-[2.5px] rounded">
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

          <div className="ml-auto mt-auto">
            {album.id === current?.albumId ? (
              <Button size="icon-lg" className="rounded-full">
                <MusicPlaying />
              </Button>
            ) : (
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
            )}
          </div>
        </div>
      </div>
      {infoBelow && (
        <div className="space-y-1">
          {!hideFields.has("title") && (
            <p className="text-lg truncate leading-tight">{album.title}</p>
          )}
          {!hideFields.has("artists") && (
            <p className="text-sm truncate opacity-70">
              {album.artists?.map((a) => a.name).join(", ")}
            </p>
          )}
          {!hideFields.has("releaseDate") && album.releaseDate && (
            <p className="text-xs line-clamp-1 opacity-70">
              {format(album.releaseDate, "yyyy")}
            </p>
          )}
        </div>
      )}
    </Link>
  );
});
