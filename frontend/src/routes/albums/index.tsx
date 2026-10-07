import { createFileRoute } from "@tanstack/react-router";
import { VirtuosoGrid } from "react-virtuoso";
import { useQuery } from "@tanstack/react-query";
import { GetAlbums } from "@services/internal/services/player";
import { useEffect, useRef, useState } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { useScrollParent } from "@/hooks/use-scroll-parent";
import { AlbumItem } from "@/components/album-item";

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

  console.log(albums);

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
            albums[index] && <AlbumItem album={albums[index]} />
          }
        />
      )}
    </div>
  );
}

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
