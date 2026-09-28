import { createFileRoute } from "@tanstack/react-router";
import {
  GetAlbums,
  GetMostPlayedAlbums,
  GetRecentReleases,
} from "@services/internal/services/player";
import { useQuery } from "@tanstack/react-query";
import React, { useMemo } from "react";
import { greeter, shuffleArray } from "@/lib/utils";
import { useSession } from "@/stores/session";
import ItemCarousel from "@/components/item-carousel";
import { AlbumItem } from "@/components/album-item";

export const Route = createFileRoute("/")({
  component: PageComponent,
});

function PageComponent() {
  const session = useSession((state) => state.data);
  return (
    <div className="flex flex-col mt-4 gap-12">
      <div className="space-y-1 mb-4">
        <h3 className="text-5xl font-bold mb-2">
          {greeter(session?.user.name)}
        </h3>
        <p className="font-light text-lg opacity-70">
          What are we listening to ?
        </p>
      </div>

      <AlbumCarousel />
      <RecentlyPlayedCarousel />
      <MostPlayedCarousel />
    </div>
  );
}

function AlbumCarousel() {
  const {
    data: albums,
    isLoading,
    error,
  } = useQuery({
    queryKey: ["albums"],
    queryFn: GetAlbums,
  });

  const items = useMemo(() => shuffleArray(albums ?? []), [albums]);

  return (
    <ItemCarousel
      title="Explore from your library"
      className="-mr-3 h-74.5 hide-scrollbar overflow-y-hidden"
      components={{ Item: ItemComponent }}
      data={items}
      totalCount={items.length}
      computeItemKey={(_, album) => album.id}
      defaultItemHeight={204}
      itemContent={(_, album) => (
        <AlbumItem
          album={album}
          hideFields={new Set(["releaseDate"])}
          className="size-58"
        />
      )}
    />
  );
}

function RecentlyPlayedCarousel() {
  const {
    data: albums,
    isLoading,
    error,
  } = useQuery({
    queryKey: ["recent-albums"],
    queryFn: GetRecentReleases,
  });

  const items = albums ?? [];

  return (
    <ItemCarousel
      title="Recent Releases"
      className="-mr-3 h-74.5 hide-scrollbar overflow-y-hidden"
      components={{ Item: ItemComponent }}
      data={items}
      totalCount={items.length}
      computeItemKey={(_, album) => album.id}
      defaultItemHeight={204}
      itemContent={(_, album) => (
        <AlbumItem
          album={album}
          hideFields={new Set(["releaseDate"])}
          className="size-58"
        />
      )}
    />
  );
}

function MostPlayedCarousel() {
  const {
    data: albums,
    isLoading,
    error,
  } = useQuery({
    queryKey: ["most-played-albums"],
    queryFn: GetMostPlayedAlbums,
  });

  const items = albums ?? [];

  return (
    <ItemCarousel
      title="Most Played Albums"
      className="-mr-3 h-74.5 hide-scrollbar overflow-y-hidden"
      components={{ Item: ItemComponent }}
      data={items}
      totalCount={items.length}
      computeItemKey={(_, album) => album.id}
      defaultItemHeight={204}
      itemContent={(_, album) => (
        <AlbumItem
          album={album}
          hideFields={new Set(["releaseDate"])}
          className="size-58"
        />
      )}
    />
  );
}

const ItemComponent = React.forwardRef<
  HTMLDivElement,
  React.ComponentProps<"div">
>((props, ref) => <div {...props} ref={ref} className="pr-3 align-top" />);

// function AlbumLink({ album }: { album: Album }) {
//   const current = usePlayer((state) => state.current);
//   return (
//     <Link
//       to="/albums/$albumId"
//       className="text-2xl block space-y-2 group/album-link size-58 group/album-link"
//       params={{ albumId: album.id }}
//     >
//       <div className="relative aspect-square w-full">
//         <Image
//           src={album.savedImage ?? album.image}
//           alt={album.title}
//           className="group-hover/album-link:bg- transition-all duration-200"
//         >
//           <Music2 className="opacity-70 size-1/6" />
//         </Image>

//         <div className="absolute flex flex-col justify-between p-3 inset-0 bg-background/60 opacity-0 group-hover/album-link:opacity-100 transition-opacity duration-200 backdrop-blur-[2.5px] rounded">
//           <div className="w-full">
//             <h4 className="text-xl font-semibold line-clamp-2 whitespace-break-spaces">
//               {album.title}
//             </h4>
//             <p className="text-sm opacity-80 truncate">
//               {album.artists?.map((a) => a.name).join(", ")}
//             </p>
//           </div>

//           <div className="ml-auto">
//             {album.id === current?.albumId ? (
//               <Button size="icon-lg" className="rounded-full">
//                 <MusicPlaying />
//               </Button>
//             ) : (
//               <div className="flex gap-1 items-center">
//                 <div className="flex flex-col gap-1 justify-center">
//                   <Button
//                     size="icon-sm"
//                     variant="outline"
//                     className="rounded-full"
//                   >
//                     <CornerUpRight />
//                   </Button>
//                   <Button
//                     size="icon-sm"
//                     variant="outline"
//                     className="rounded-full"
//                   >
//                     <ChevronLast />
//                   </Button>
//                 </div>
//                 <Button className="size-12 rounded-full" size="icon-lg">
//                   <Play fill="white" stroke="white" className="size-6" />
//                 </Button>
//               </div>
//             )}
//           </div>
//         </div>
//       </div>
//     </Link>
//   );
// }
