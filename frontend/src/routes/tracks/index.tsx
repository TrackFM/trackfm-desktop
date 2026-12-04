import { createFileRoute } from "@tanstack/react-router";
import { ListMusic } from "lucide-react";
import { TableVirtuoso } from "react-virtuoso";
import { forwardRef } from "react";
import type { TableComponents } from "react-virtuoso";
import { useAllTracksQuery } from "@/queries/tracks";
import { useScrollParent } from "@/hooks/use-scroll-parent";
import { formatTime } from "@/lib/utils";
import Image from "@/components/ui/image";
import SourceIcon from "@/components/icons/source-icon";
import { Badge } from "@/components/ui/badge";
import { usePlayer } from "@/stores/player";
import { useSettings } from "@/stores/settings";

export const Route = createFileRoute("/tracks/")({
  component: RouteComponent,
});

type Track = NonNullable<ReturnType<typeof useAllTracksQuery>["data"]>[number];

const components: TableComponents<Track> = {
  Table: (props) => (
    <table
      {...props}
      className="w-full table-fixed text-sm border-separate border-spacing-0"
    />
  ),
  TableHead: forwardRef(({ style, ...props }, ref) => (
    <thead {...props} ref={ref} style={{ ...style, top: "3.5rem" }} />
  )),
  TableRow: ({ item: _item, ...props }) => (
    <tr
      {...props}
      className="border-b hover:bg-muted/50 transition-colors [&>td]:first:rounded-l-xl [&>td]:last:rounded-r-xl"
    />
  ),
};

function RouteComponent() {
  const musicSource = useSettings((state) => state.settings.sources);
  const { data: tracks = [], isPending } = useAllTracksQuery();
  const { containerRef, scrollParent } = useScrollParent([tracks.length]);

  if (isPending) {
    return null;
  }

  if (tracks.length === 0) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-1.5 text-center text-sm opacity-70">
        <ListMusic className="opacity-70" />
        No Tracks
      </div>
    );
  }

  return (
    <div>
      {/* hide tracks behind header  */}
      <div className="sticky top-0 z-3 -mt-14 h-14 bg-[#1B1B1C]" />

      <div ref={containerRef}>
        {scrollParent && (
          <TableVirtuoso
            customScrollParent={scrollParent}
            overscan={560}
            data={tracks}
            computeItemKey={(_, t) => t.id}
            components={components}
            fixedHeaderContent={() => (
              <tr className="text-muted-foreground [&>th]:bg-background [&>th]:px-3 [&>th]:py-2 [&>th]:font-medium [&>th]:first:rounded-l-xl [&>th]:last:rounded-r-xl">
                <th className="px-3 py-2 font-medium w-full text-left">
                  Track
                </th>
                <th className="w-1/2 text-left">Album</th>
                <th className="w-1/3 text-left">Artist(s)</th>
                <th className="w-24 text-right">Duration</th>
                <th className="w-1/6 text-right">Source</th>
              </tr>
            )}
            itemContent={(_, track) => (
              <>
                <td className="px-3 py-2">
                  <div className="flex min-w-0 items-center gap-3">
                    <Image
                      src={track.savedImage ?? track.image}
                      alt=""
                      className="size-10 shrink-0 rounded-md"
                    >
                      {/* placeholder */}
                    </Image>
                    <span className="truncate">{track.title}</span>
                  </div>
                </td>
                <td className="truncate px-3 py-2">{track.albumTitle}</td>
                <td className="truncate px-3 py-2">
                  {track.artists.map((a) => a.name).join(", ")}
                </td>
                <td className="px-3 py-2 text-right tabular-nums text-muted-foreground">
                  {formatTime(track.duration / 1000)}
                </td>
                <td className="px-3 py-2 text-right">
                  <Badge
                    variant="secondary"
                    className="px-1.5 py-2.5 text-sm rounded-md font-light"
                  >
                    <SourceIcon type={track.source.type} className="size-5" />
                    {musicSource.find((s) => s.id === track.source.id)?.name}
                  </Badge>
                </td>
              </>
            )}
          />
        )}
      </div>
    </div>
  );
}
