import { ChevronLeft, ChevronRight, RefreshCcw, RotateCw } from "lucide-react";
import React, { useRef, useState } from "react";
import { Virtuoso } from "react-virtuoso";
import { Button } from "./ui/button";
import { Skeleton } from "./ui/skeleton";
import { Tooltip, TooltipContent, TooltipTrigger } from "./ui/tooltip";
import type { VirtuosoProps } from "react-virtuoso";

interface ItemCarouselProps<TData, TContext> extends VirtuosoProps<
  TData,
  TContext
> {
  title: string;
  onRefesh?: () => void;
}

export default function ItemCarousel<TData, TContext>({
  title,
  onRefesh,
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
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex gap-2 items-center">
          <h3 className="text-2xl font-semibold">{title}</h3>
          {onRefesh && (
            <Tooltip>
              <TooltipTrigger
                render={
                  <Button size="icon-xs" variant="ghost" onClick={onRefesh}>
                    <RotateCw className="opacity-60" />
                  </Button>
                }
              />
              <TooltipContent>Refresh</TooltipContent>
            </Tooltip>
          )}
        </div>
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
          overscan={{ main: 2, reverse: 2 }}
          scrollerRef={(el) => (scrollerRef.current = el as HTMLElement | null)}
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

interface ItemCarouselLoadingProps {
  title: string;
}

export function ItemCarouselLoading({ title }: ItemCarouselLoadingProps) {
  return (
    <div className="space-y-2 mb-4">
      <div className="flex items-center justify-between">
        <h3 className="text-2xl font-semibold">{title}</h3>
        <div className="flex gap-2">
          <Button variant="ghost" size="icon" disabled>
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="icon" disabled>
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <div className="w-full flex gap-3">
        {Array.from({ length: 25 }).map((_, i) => (
          <div key={i} className="space-y-2">
            <Skeleton className="size-58 rounded-xl" />
            <div className="space-y-2">
              <Skeleton className="h-6 w-full" />
              <Skeleton className="h-4 w-1/2" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
