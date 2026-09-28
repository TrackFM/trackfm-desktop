import { ChevronLeft, ChevronRight } from "lucide-react";
import React, { useEffect, useRef, useState } from "react";
import { Virtuoso } from "react-virtuoso";
import { Button } from "./ui/button";
import type { ListProps, VirtuosoHandle, VirtuosoProps } from "react-virtuoso";

interface ItemCarouselProps<TData, TContext> extends VirtuosoProps<
  TData,
  TContext
> {
  title: string;
}

export default function ItemCarousel<TData, TContext>({
  title,
  data = [],
  totalCount,
  defaultItemHeight = 0,
  ...props
}: ItemCarouselProps<TData, TContext>) {
  const virtuosoRef = useRef<VirtuosoHandle>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const [containerWidth, setContainerWidth] = useState(0);
  const [pageIndex, setPageIndex] = useState(0);

  const count = data.length || totalCount || 0;

  useEffect(() => {
    if (!containerRef.current) return;

    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        setContainerWidth(entry.contentRect.width);
      }
    });

    observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, []);

  const visibleCount = Math.max(
    1,
    Math.floor(containerWidth / defaultItemHeight),
  );
  const maxIndex = Math.max(0, count - visibleCount);

  const scroll = (dir: "backward" | "forward") => {
    const to =
      dir === "forward"
        ? Math.min(maxIndex, pageIndex + visibleCount)
        : Math.max(0, pageIndex - visibleCount);

    setPageIndex(to);
    virtuosoRef.current?.scrollToIndex({
      index: to,
      align: "start",
      behavior: "smooth",
    });
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <h3 className="text-2xl font-semibold">{title}</h3>
        <div className="flex gep-2">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => scroll("backward")}
            disabled={pageIndex <= 0}
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => scroll("forward")}
            disabled={pageIndex >= maxIndex}
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <div ref={containerRef} className="w-full">
        <Virtuoso
          ref={virtuosoRef}
          horizontalDirection
          data={data}
          totalCount={totalCount}
          {...props}
        />
      </div>
    </div>
  );
}

export const AlbumItemComponent = React.forwardRef<
  HTMLDivElement,
  React.ComponentProps<"div">
>((props, ref) => <div {...props} ref={ref} className="pr-3 align-top" />);
