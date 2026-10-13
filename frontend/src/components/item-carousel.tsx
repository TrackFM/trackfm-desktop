import { ChevronLeft, ChevronRight } from "lucide-react";
import React, { useRef, useState } from "react";
import { Virtuoso } from "react-virtuoso";
import { Button } from "./ui/button";
import type { VirtuosoProps } from "react-virtuoso";

interface ItemCarouselProps<TData, TContext> extends VirtuosoProps<
  TData,
  TContext
> {
  title: string;
}

export default function ItemCarousel<TData, TContext>({
  title,
  ...props
}: ItemCarouselProps<TData, TContext>) {
  const scrollerRef = useRef<HTMLElement | null>(null);
  const [atStart, setAtStart] = useState(true);
  const [atEnd, setAtEnd] = useState(false);

  const scroll = (dir: -1 | 1) => {
    const el = scrollerRef.current;
    if (!el) return;

    const item = el.querySelector<HTMLElement>("[data-index]");
    if (!item) return;

    const itemWidth = item.offsetWidth;
    const visibleCount = Math.max(1, Math.floor(el.clientWidth / itemWidth));
    const currentIndex = Math.round(el.scrollLeft / itemWidth);

    el.scrollTo({
      left: (currentIndex + dir * visibleCount) * itemWidth,
      behavior: "smooth",
    });
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <h3 className="text-2xl font-semibold">{title}</h3>
        <div className="flex gap-2">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => scroll(-1)}
            disabled={atStart}
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => scroll(1)}
            disabled={atEnd}
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <div className="w-full">
        <Virtuoso
          {...props}
          horizontalDirection
          scrollerRef={(el) => {
            scrollerRef.current = el as HTMLElement | null;
          }}
          atTopStateChange={setAtStart}
          atBottomStateChange={setAtEnd}
        />
      </div>
    </div>
  );
}

export const AlbumItemComponent = React.forwardRef<
  HTMLDivElement,
  React.ComponentProps<"div">
>((props, ref) => <div {...props} ref={ref} className="pr-3 align-top" />);
