import { GetArtist } from "@services/internal/services/player";
import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { ChevronLast, CornerUpRight, Play } from "lucide-react";
import Image from "@/components/ui/image";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/artists/$artistId")({
  validateSearch: z.object({
    sourceId: z.string().nullable().optional(),
  }),
  component: RouteComponent,
});

function RouteComponent() {
  const { artistId } = Route.useParams();
  const { sourceId } = Route.useSearch();

  const { data: artist } = useQuery({
    queryFn: () => GetArtist(sourceId ?? "", artistId),
    queryKey: ["artist", artistId],
  });

  if (!artist) return null;

  return (
    <div className="flex flex-col gap-4">
      <div className="relative shrink-0 -mt-15 overflow-y-clip -mx-3">
        <div className="max-h-140 w-full min-h-80 aspect-video mask-[linear-gradient(to_bottom,black_10%,rgb(0_0_0/0.8)_40%,rgb(0_0_0/0.35)_70%,rgb(0_0_0/0.1)_88%,transparent_100%)]">
          <div
            className="h-full bg-cover bg-position-[center_15%]"
            style={{
              backgroundImage: `url(${artist.savedFanart || artist.fanartUrl})`,
            }}
          />
        </div>
        <div className="absolute inset-x-0 bottom-6 flex flex-col items-center gap-4">
          <div className="relative h-16 w-40 sm:h-24 sm:w-64 lg:h-32 lg:w-80">
            <Image
              className="size-full object-contain object-bottom"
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
      <pre>{JSON.stringify(artist, null, 2)}</pre>
    </div>
  );
}
