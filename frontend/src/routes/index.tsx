import { createFileRoute } from "@tanstack/react-router";
import { GetAlbums } from "@services/internal/services/player";
import { useQuery } from "@tanstack/react-query";
import React, { useMemo, useRef, useState } from "react";
import { Virtuoso } from "react-virtuoso";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { ListRange, VirtuosoHandle } from "react-virtuoso";
import { greeter, shuffleArray } from "@/lib/utils";
import { useSession } from "@/stores/session";
import Image from "@/components/ui/image";
import { Button } from "@/components/ui/button";
import { ButtonGroup } from "@/components/ui/button-group";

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
  const virtuosoRef = useRef<VirtuosoHandle>(null);

  const {
    data: albums,
    isLoading,
    error,
  } = useQuery({
    queryKey: ["albums"],
    queryFn: GetAlbums,
  });

  const [range, setRange] = useState<ListRange>({ startIndex: 0, endIndex: 0 });
  const items = useMemo(() => shuffleArray(albums ?? []), [albums]);

  const ItemComponent = useMemo(
    () =>
      React.forwardRef<HTMLDivElement, React.ComponentProps<"div">>(
        (props, ref) => <div {...props} ref={ref} className="pr-3" />,
      ),
    [],
  );

  const scroll = (dir: "backward" | "forward") => {
    const { startIndex, endIndex } = range;
    const visibleCount = endIndex - startIndex - 1;

    virtuosoRef.current?.scrollToIndex({
      index:
        dir === "forward"
          ? startIndex + visibleCount
          : startIndex - visibleCount,
      align: "start",
      behavior: "smooth",
    });
  };

  return (
    <div className="space-y-2">
      <div className="flex justify-between items-center">
        <h3>Test</h3>
        <ButtonGroup>
          <Button
            variant="outline"
            size="icon"
            onClick={() => scroll("backward")}
            disabled={range.startIndex === 0}
          >
            <ChevronLeft />
          </Button>
          <Button
            variant="outline"
            size="icon"
            onClick={() => scroll("forward")}
            disabled={range.endIndex === items.length - 1}
          >
            <ChevronRight />
          </Button>
        </ButtonGroup>
      </div>

      <Virtuoso
        ref={virtuosoRef}
        className="-mr-3 h-48 overflow-y-hidden hide-scrollbar snap-x snap-mandatory"
        data={items}
        totalCount={items.length}
        computeItemKey={(_, album) => album.id}
        horizontalDirection
        rangeChanged={(value) => setRange(value)}
        components={{
          Item: ItemComponent,
        }}
        itemContent={(_, album) => (
          <Image
            src={album.savedImage ?? album.image}
            alt={album.title}
            className="size-48"
          />
        )}
      />
    </div>
  );
}
