import { GetAlbums } from "@services/internal/services/filesprovider";
import { Link, createFileRoute } from "@tanstack/react-router";
import { memo, useEffect, useRef, useState } from "react";
import { VirtuosoGrid } from "react-virtuoso";
import { useQuery } from "@tanstack/react-query";
import { Music2, Play } from "lucide-react";
import { format } from "date-fns";
import { useShallow } from "zustand/shallow";
import type { GetAlbumsRow } from "@services/db/generated";
import Image from "@/components/ui/image";
import { getThumbnail } from "@/lib/utils";
import { Skeleton } from "@/components/ui/skeleton";
import { usePlayer } from "@/stores/player";
import { Button } from "@/components/ui/button";
import MusicPlaying from "@/components/music-playing";
import { useScrollParent } from "@/hooks/use-scroll-parent";

export const Route = createFileRoute("/albums/")({
  component: RouteComponent,
});

function RouteComponent() {
  const { containerRef, scrollParent } = useScrollParent();

  const {
    data: albums,
    isLoading,
    error,
  } = useQuery({
    queryKey: ["albums"],
    queryFn: GetAlbums,
  });

  return (
    <div ref={containerRef}>
      {isLoading && <AlbumsSkeletonGrid />}

      {error && <div>Erreur lors du chargement des albums</div>}

      {albums && scrollParent && (
        <VirtuosoGrid
          customScrollParent={scrollParent}
          totalCount={albums.length}
          listClassName="grid grid-cols-[repeat(auto-fill,minmax(180px,1fr))] gap-4"
          itemContent={(index) =>
            albums[index] && <AlbumLink album={albums[index]} />
          }
        />
      )}
    </div>
  );
}

const AlbumLink = memo(function AlbumLink({ album }: { album: GetAlbumsRow }) {
  const { current, playerServerUrl } = usePlayer(
    useShallow((state) => ({
      current: state.current,
      playerServerUrl: state.playerServerUrl,
    })),
  );

  const thumbnailUrl = album.saved_thumbnail
    ? `${playerServerUrl}/image/${album.saved_thumbnail}`
    : album.thumbnail_url;

  return (
    <Link
      to="/albums/$albumId"
      className="text-2xl block space-y-2 group/album-link"
      params={{ albumId: album.id }}
    >
      <div className="relative aspect-square w-full">
        {thumbnailUrl ? (
          <Image
            src={thumbnailUrl}
            alt={album.title}
            className="rounded-md h-full"
          />
        ) : (
          <div className="h-full flex items-center bg-card/80 justify-center aspect-square shrink-0 rounded-2xl">
            <Music2 className="opacity-70 size-1/6" />
          </div>
        )}

        {album.title === current?.album ? (
          <Button
            size="icon-lg"
            className="absolute size-12 bottom-2 right-2 rounded-full"
          >
            <MusicPlaying />
          </Button>
        ) : (
          <Button
            size="icon-lg"
            className="rounded-full size-12 duration-200 absolute bottom-2 right-2 transition-opacity opacity-0 group-hover/album-link:opacity-100"
          >
            <Play className="size-6" fill="white" stroke="white" />
          </Button>
        )}
      </div>

      <div className="space-y-1">
        <p className="text-lg truncate">{album.title}</p>
        <p className="text-sm truncate opacity-70">
          {album.artist_names.split(",").join(", ")}
        </p>
        {album.released_date && (
          <p className="text-xs line-clamp-1 opacity-70">
            {format(album.released_date, "yyyy")}
          </p>
        )}
      </div>
    </Link>
  );
});

function AlbumsSkeletonGrid() {
  return (
    <div className="grid grid-cols-[repeat(auto-fill,minmax(180px,1fr))] gap-4">
      {Array.from({ length: 52 }).map((_, index) => (
        <div key={index} className="flex flex-col space-y-2">
          <Skeleton className="aspect-square w-full rounded-md" />
          <Skeleton className="h-4 w-3/4" />
        </div>
      ))}
    </div>
  );
}
