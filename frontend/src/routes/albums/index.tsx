import { GetAlbums } from "@services/internal/services/filesprovider";
import { Link, createFileRoute } from "@tanstack/react-router";
import { memo, useEffect, useRef, useState } from "react";
import { VirtuosoGrid } from "react-virtuoso";
import { useQuery } from "@tanstack/react-query";
import type { Album } from "../../../bindings/trackfm/db/generated";
import Image from "@/components/ui/image";
import { getThumbnail } from "@/lib/utils";

export const Route = createFileRoute("/albums/")({
  component: RouteComponent,
});

function RouteComponent() {
  const containerRef = useRef<HTMLDivElement>(null);
  const [scrollParent, setScrollParent] = useState<HTMLElement | null>(null);

  const {
    data: albums,
    isLoading,
    error,
  } = useQuery({
    queryKey: ["albums"],
    queryFn: GetAlbums,
  });

  useEffect(() => {
    const viewport = containerRef.current?.closest<HTMLElement>(
      '[data-slot="scroll-area-viewport"]',
    );

    if (viewport) {
      setScrollParent(viewport);
    }
  }, [albums]);

  return (
    <div ref={containerRef}>
      {isLoading && <div>Loading...</div>}

      {error && <div>Erreur lors du chargement des albums</div>}

      {albums && scrollParent && (
        <VirtuosoGrid
          customScrollParent={scrollParent}
          totalCount={albums.length}
          listClassName="grid grid-cols-[repeat(auto-fill,minmax(180px,1fr))] gap-4"
          itemContent={(index) => <AlbumLink album={albums[index] as Album} />}
        />
      )}
    </div>
  );
}

const AlbumLink = memo(function AlbumLink({ album }: { album: Album }) {
  const { data: thumbnail = "" } = useQuery({
    queryKey: ["album-thumbnail", album.id],
    queryFn: () => getThumbnail(album),
  });

  return (
    <Link
      to="/albums/$albumId"
      className="text-2xl"
      params={{ albumId: album.id }}
    >
      <Image src={thumbnail} alt={album.title} className="aspect-square" />
    </Link>
  );
});
