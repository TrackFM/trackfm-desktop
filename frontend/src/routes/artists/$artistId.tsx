import { GetArtist, GetArtistAlbums } from "@services/internal/services/player";
import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { ChevronLast, CornerUpRight, Play } from "lucide-react";
import { VirtuosoGrid } from "react-virtuoso";
import Image from "@/components/ui/image";
import { Button } from "@/components/ui/button";
import { AlbumItem } from "@/components/album-item";
import { useScrollParent } from "@/hooks/use-scroll-parent";
import SourceIcon from "@/components/icons/source-icon";
import { useSettings } from "@/stores/settings";
import { Separator } from "@/components/ui/separator";

export const Route = createFileRoute("/artists/$artistId")({
  validateSearch: z.object({
    sourceId: z.string().nullable().optional(),
  }),
  component: RouteComponent,
});

function RouteComponent() {
  const { artistId } = Route.useParams();

  const { data: artist } = useQuery({
    queryFn: () => GetArtist(artistId),
    queryKey: ["artist", artistId],
  });
  console.log(artistId, artist?.source);

  const musicSources = useSettings((state) => state.settings.sources);

  if (!artist) return null;

  return (
    <div className="flex flex-col gap-6">
      <div className="relative shrink-0 -mt-15 overflow-y-clip -mx-3">
        <div
          className="max-h-140 w-full min-h-80 aspect-video bg-cover bg-position-[center_15%] mask-[linear-gradient(to_bottom,black_10%,rgb(0_0_0/0.8)_40%,rgb(0_0_0/0.35)_70%,rgb(0_0_0/0.1)_88%,transparent_100%)]"
          style={{
            backgroundImage: `url(${artist.savedFanart || artist.fanartUrl})`,
          }}
        />
        <div className="absolute inset-x-0 bottom-6 flex flex-col items-center gap-4">
          <div className="relative h-16 w-40 sm:h-24 sm:w-64 lg:h-32 lg:w-80">
            <Image
              className="size-full object-contain object-bottom rounded-none"
              placeholderClassname="bg-transparent"
              src={artist.savedLogo || (artist.logoUrl as string)}
              alt={artist.name || ""}
              skeleton={false}
            >
              <h2 className="text-6xl text-center font-semibold">
                {artist.name}
              </h2>
            </Image>
          </div>
          <div className="flex items-center gap-2">
            <Button size="icon-lg" variant="outline" className="rounded-full">
              <CornerUpRight />
            </Button>
            <Button className="size-15 rounded-full">
              <Play fill="white" className="size-3/4" />
            </Button>
            <Button size="icon-lg" variant="outline" className="rounded-full">
              <ChevronLast />
            </Button>
          </div>
        </div>
      </div>

      <div className="flex gap-2 items-center">
        {artist.source?.map((s) => (
          <div className="rounded-lg h-7 bg-secondary flex items-center gap-1.5 px-2.5 text-sm">
            <SourceIcon type={s.type} className="size-4" />
            {musicSources?.find((ms) => ms.id === s.id)?.name}
          </div>
        ))}
      </div>

      <AlbumsGrid artistMbzid={artist.mbzid || artist.id} />

      <pre>{JSON.stringify(artist, null, 2)}</pre>
    </div>
  );
}

interface AlbumsGridProps {
  artistMbzid: string;
}

function AlbumsGrid({ artistMbzid }: AlbumsGridProps) {
  const { containerRef, scrollParent } = useScrollParent();

  const {
    data: albums,
    isLoading,
    error,
  } = useQuery({
    queryKey: ["albums", artistMbzid],
    queryFn: () => GetArtistAlbums(artistMbzid, ""),
  });

  return (
    <div className="space-y-6">
      <h3 className="text-3xl font-semibold">Albums ({albums?.length})</h3>
      <div ref={containerRef}>
        {error && <div>Erreur lors du chargement des albums</div>}

        {albums && scrollParent && (
          <VirtuosoGrid
            customScrollParent={scrollParent}
            totalCount={albums.length}
            listClassName="grid grid-cols-[repeat(auto-fill,minmax(180px,1fr))] gap-4"
            overscan={750}
            itemContent={(index) =>
              albums[index] && (
                <AlbumItem
                  album={albums[index]}
                  hideFields={new Set(["artists"])}
                />
              )
            }
          />
        )}
      </div>
    </div>
  );
}
