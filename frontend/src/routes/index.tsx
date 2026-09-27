import { createFileRoute } from "@tanstack/react-router";
import { GetAlbums } from "@services/internal/services/player";
import { useQuery } from "@tanstack/react-query";
import React, { useMemo } from "react";
import { Music2 } from "lucide-react";
import { greeter, shuffleArray } from "@/lib/utils";
import { useSession } from "@/stores/session";
import Image from "@/components/ui/image";
import ItemCarousel from "@/components/item-carousel";

export const Route = createFileRoute("/")({
  component: PageComponent,
});

function PageComponent() {
  const session = useSession((state) => state.data);
  return (
    <div className="flex flex-col mt-4 gap-4">
      <div className="space-y-1">
        <h3 className="text-3xl font-bold mb-2">
          {greeter(session?.user.name)}
        </h3>
        <p className="font-light opacity-70">What are we listening to ?</p>
      </div>

      <AlbumCarousel />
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

  const ItemComponent = useMemo(
    () =>
      React.forwardRef<HTMLDivElement, React.ComponentProps<"div">>(
        (props, ref) => <div {...props} ref={ref} className="pr-3" />,
      ),
    [],
  );

  return (
    <ItemCarousel
      title="Albums"
      className="-mr-3 h-48 overflow-y-hidden hide-scrollbar"
      components={{ Item: ItemComponent }}
      data={items}
      totalCount={items.length}
      computeItemKey={(_, album) => album.id}
      defaultItemHeight={204}
      itemContent={(_, album) => (
        <Image
          src={album.savedImage ?? album.image}
          alt={album.title}
          className="size-48"
        >
          <div className="flex items-center bg-card/80 justify-center aspect-square shrink-0 rounded-2xl">
            <Music2 className="opacity-70 size-7" />
          </div>
        </Image>
      )}
    />
  );
}
