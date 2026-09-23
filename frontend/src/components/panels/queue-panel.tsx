import { useShallow } from "zustand/shallow";
import React, { useEffect, useRef, useState } from "react";
import { Virtuoso, VirtuosoGrid } from "react-virtuoso";
import { ListMusic } from "lucide-react";
import Image from "../ui/image";
import { Panel } from "../ui/panel";
import { ScrollArea } from "../ui/scroll-area";
import MusicPlaying from "../music-playing";
import { Separator } from "../ui/separator";
import { Button } from "../ui/button";
import type { ReactNode } from "react";
import type { Song } from "@/stores/player";
import { usePlayer } from "@/stores/player";
import { formatTime } from "@/lib/utils";
import { useScrollParent } from "@/hooks/use-scroll-parent";

export default function QueuePanel() {
  const { current, queue, clearQueue } = usePlayer(
    useShallow((state) => ({
      queue: state.queue,
      current: state.current,
      clearQueue: state.clearQueue,
    })),
  );

  return (
    <Panel side="right" group="right" name="queue">
      <div className="flex flex-1 min-h-0 flex-col gap-4">
        <h1>Queue</h1>
        {current && (
          <>
            <QueueEntry song={current} pos={<MusicPlaying />} /> <Separator />
          </>
        )}
        <div className="flex justify-between items-center">
          <span className="text-sm">Next ({queue.length})</span>
          <Button
            variant="secondary"
            size="sm"
            className="mr-1"
            onClick={clearQueue}
            disabled={queue.length === 0}
          >
            Clear
          </Button>
        </div>
        <ScrollArea className="flex-1 min-h-0 pr-4">
          <QueueList songs={queue} />
        </ScrollArea>
      </div>
    </Panel>
  );
}

interface QueueListProps {
  songs: Array<Song>;
}

function QueueList({ songs }: QueueListProps) {
  const { containerRef, scrollParent } = useScrollParent();

  return (
    <div ref={containerRef}>
      {scrollParent && (
        <Virtuoso
          customScrollParent={scrollParent}
          data={songs}
          components={{
            List: React.forwardRef<HTMLDivElement, React.ComponentProps<"div">>(
              (props, ref) => (
                <div {...props} ref={ref} className="space-y-2" />
              ),
            ),
          }}
          itemContent={(index, song) => (
            <QueueEntry song={song} pos={index + 1} />
          )}
        />
      )}
    </div>
  );
}

interface QueueEntryProps {
  pos: ReactNode;
  song: Song;
}

function QueueEntry({ song, pos }: QueueEntryProps) {
  console.log(song.duration);
  return (
    <div key={song.url} className="flex gap-2 items-center">
      <span className="font-mono flex justify-center w-10 tabular-nums">
        {pos}
      </span>
      <Image src={song.img as string} alt="" className="size-12 shrink-0" />
      <div className="flex justify-between items-center w-full min-w-0 gap-3">
        <div className="min-w-0 flex-1 space-y-px">
          <h4 className="truncate">{song.name}</h4>
          <p className="truncate text-xs opacity-70">{song.artist}</p>
        </div>

        <span className="text-sm">
          {song.duration ? formatTime(song.duration / 1000) : "--:--"}
        </span>
      </div>
    </div>
  );
}
