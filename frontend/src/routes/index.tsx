import { Link, createFileRoute } from "@tanstack/react-router";
import { DatabaseX } from "lucide-react";
import { greeter } from "@/lib/utils";
import { useSession } from "@/stores/session";
import ItemCarousel, {
  AlbumItemComponent,
  ItemCarouselLoading,
} from "@/components/item-carousel";
import { AlbumItem, TrackItem } from "@/components/album-item";
import {
  useAlbumsQuery,
  useMostPlayedTracksQuery,
  useRecentAlbumsQuery,
  useRecentlyAddedAlbumsQuery,
} from "@/queries/albums";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/")({
  component: PageComponent,
});

function PageComponent() {
  const session = useSession((state) => state.data);

  const { data: albums } = useAlbumsQuery(true);
  const { data: recentAlbums } = useRecentAlbumsQuery();
  const { data: recentlyAddedAlbums } = useRecentlyAddedAlbumsQuery();
  const { data: mostPlayedTracks } = useMostPlayedTracksQuery();

  const isEmpty =
    albums?.length === 0 &&
    recentAlbums?.length === 0 &&
    recentlyAddedAlbums?.length === 0 &&
    mostPlayedTracks?.length === 0;

  return (
    <div className="flex flex-col mt-8 gap-12 mb-8 flex-1">
      <div className="space-y-1">
        <h3 className="text-5xl font-bold mb-2">
          {greeter(session?.user.name)}
        </h3>
        {!isEmpty && (
          <p className="font-light text-lg opacity-70">
            What are we listening ?
          </p>
        )}
      </div>
      {isEmpty ? (
        <div className="flex-1 flex flex-col justify-center items-center">
          <div className="flex flex-col items-center gap-2 p-6">
            <DatabaseX />
            <h3 className="text-lg font-semibold">No Sources Configured</h3>
            <p className="text-sm opacity-70">
              Add one or more sources to start listening to music.
            </p>
            <Button
              press="scale"
              render={
                <Link to="/settings" search={{ tab: "sources" }}>
                  Configure a Source
                </Link>
              }
            />
          </div>
        </div>
      ) : (
        <div className="space-y-8">
          <AlbumCarousel />
          <RecentlyAddedCarousel />
          <RecentReleasesCaroussel />
          <MostPlayedCarousel />
        </div>
      )}
    </div>
  );
}

function AlbumCarousel() {
  const { data: albums, isLoading, refetch } = useAlbumsQuery(true);

  if (isLoading)
    return <ItemCarouselLoading title="Explore from your library" />;

  const items = albums ?? [];

  if (items.length === 0) return null;

  return (
    <ItemCarousel
      heading="Explore from your library"
      onRefesh={refetch}
      className="-mr-3 h-74.5 hide-scrollbar overflow-y-hidden"
      components={{ Item: AlbumItemComponent }}
      data={items}
      totalCount={albums?.length}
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

function RecentReleasesCaroussel() {
  const { data: albums, isLoading, refetch } = useRecentAlbumsQuery();

  if (isLoading) return <ItemCarouselLoading title="Recent Releases" />;

  const items = albums ?? [];

  if (items.length === 0) return null;

  return (
    <ItemCarousel
      heading="Recent Releases"
      onRefesh={refetch}
      className="-mr-3 h-76 hide-scrollbar overflow-y-hidden"
      components={{ Item: AlbumItemComponent }}
      data={items}
      totalCount={items.length}
      computeItemKey={(_, album) => album.id}
      defaultItemHeight={204}
      itemContent={(_, album) => (
        <AlbumItem album={album} className="size-58" />
      )}
    />
  );
}

function MostPlayedCarousel() {
  const { data: tracks, isLoading, refetch } = useMostPlayedTracksQuery();

  if (isLoading) return <ItemCarouselLoading title="Most Played Tracks" />;

  const items = tracks ?? [];

  if (items.length === 0) return null;

  return (
    <ItemCarousel
      heading="Most Played Tracks"
      onRefesh={refetch}
      className="-mr-3 h-74.5 hide-scrollbar overflow-y-hidden"
      components={{ Item: AlbumItemComponent }}
      data={items}
      totalCount={items.length}
      computeItemKey={(_, track) => track.id}
      defaultItemHeight={204}
      itemContent={(_, track) => (
        <TrackItem
          track={track}
          hideFields={new Set(["releaseDate"])}
          className="size-58"
        />
      )}
    />
  );
}

function RecentlyAddedCarousel() {
  const { data: tracks, isLoading, refetch } = useRecentlyAddedAlbumsQuery();

  if (isLoading) return <ItemCarouselLoading title="Recently Added" />;

  const items = tracks ?? [];

  if (items.length === 0) return null;

  return (
    <ItemCarousel
      heading="Recently Added"
      onRefesh={refetch}
      className="-mr-3 h-74.5 hide-scrollbar overflow-y-hidden"
      components={{ Item: AlbumItemComponent }}
      data={items}
      totalCount={items.length}
      computeItemKey={(_, track) => track.id}
      defaultItemHeight={204}
      itemContent={(_, track) => (
        <AlbumItem
          album={track}
          hideFields={new Set(["releaseDate"])}
          className="size-58"
        />
      )}
    />
  );
}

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
