import { createFileRoute } from "@tanstack/react-router";
import { VirtuosoGrid } from "react-virtuoso";
import { useQuery } from "@tanstack/react-query";
import { GetArtists } from "@services/internal/services/player";
import { Skeleton } from "@/components/ui/skeleton";
import { useScrollParent } from "@/hooks/use-scroll-parent";
import { ArtistItem } from "@/components/artist-item";

export const Route = createFileRoute("/artists/")({
  component: RouteComponent,
});

function RouteComponent() {
  const { containerRef, scrollParent } = useScrollParent();

  const {
    data: artists,
    isLoading,
    error,
  } = useQuery({
    queryKey: ["artists"],
    queryFn: () => GetArtists(),
  });

  return (
    <div ref={containerRef}>
      {isLoading && <ArtistsSkeletonGrid />}

      {error && <div>Erreur lors du chargement des artistes</div>}

      {artists && scrollParent && (
        <VirtuosoGrid
          customScrollParent={scrollParent}
          totalCount={artists.length}
          computeItemKey={(index) => artists[index]?.id ?? index}
          listClassName="grid grid-cols-2 gap-6 sm:grid-cols-[repeat(auto-fill,minmax(180px,1fr))]"
          overscan={600}
          itemContent={(index) =>
            artists[index] && <ArtistItem artist={artists[index]} />
          }
        />
      )}
    </div>
  );
}

function ArtistsSkeletonGrid() {
  return (
    <div className="grid grid-cols-2 gap-6 sm:grid-cols-[repeat(auto-fill,minmax(180px,1fr))]">
      {Array.from({ length: 52 }).map((_, index) => (
        <div key={index} className="flex flex-col gap-2">
          <Skeleton className="aspect-square w-full rounded-full" />
          <Skeleton className="mx-auto h-4 w-3/4" />
        </div>
      ))}
    </div>
  );
}
