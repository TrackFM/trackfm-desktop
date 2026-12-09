import { useShallow } from "zustand/shallow";
import { Virtuoso } from "react-virtuoso";
import { ListMusic, Music2, PauseIcon, Play } from "lucide-react";
import React, { Fragment } from "react";
import { Link } from "@tanstack/react-router";
import Image from "../ui/image";
import { Panel } from "../ui/panel";
import { ScrollArea } from "../ui/scroll-area";
import MusicPlaying from "../music-playing";
import { Separator } from "../ui/separator";
import { Button } from "../ui/button";
import { Badge } from "../ui/badge";
import type { Track } from "@services/internal/lib/player";
import type { ReactNode } from "react";
import { usePlayer } from "@/stores/player";
import { formatTime } from "@/lib/utils";
import { useScrollParent } from "@/hooks/use-scroll-parent";

export default function QueuePanel() {
  const { current, queue, previousQueue, clearQueue } = usePlayer(
    useShallow((state) => ({
      queue: state.queue,
      previousQueue: state.previousQueue,
      current: state.current,
      clearQueue: state.clearQueue,
    })),
  );

  console.log(previousQueue);

  return (
    <Panel side="right" group="right" name="queue" shortcut="Control+Q">
      <div className="flex flex-1 min-h-0 flex-col gap-4">
        <h1 className="text-lg font-semibold">Queue</h1>
        {current && <CurrentSong track={current} />}
        <div className="flex justify-between items-center">
          <span className="text-sm inline-flex items-center gap-1.5">
            Next
            <Badge variant="outline" className="rounded">
              {queue.length}
            </Badge>
          </span>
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
        <ScrollArea className="flex-1 min-h-0 pr-2">
          <QueueList tracks={queue} />
        </ScrollArea>
      </div>
    </Panel>
  );
}

interface QueueListProps {
  tracks: Array<Track>;
}

function QueueList({ tracks }: QueueListProps) {
  const { containerRef, scrollParent } = useScrollParent([tracks.length]);

  return tracks.length > 0 ? (
    <div ref={containerRef}>
      {scrollParent && (
        <Virtuoso
          customScrollParent={scrollParent}
          data={tracks}
          components={{
            List: React.forwardRef<HTMLDivElement, React.ComponentProps<"div">>(
              (props, ref) => (
                <div {...props} ref={ref} className="space-y-2" />
              ),
            ),
          }}
          itemContent={(index, song) => <QueueEntry track={song} pos={index} />}
        />
      )}
    </div>
  ) : (
    <div className="text-sm opacity-70 flex flex-col h-full text-center justify-center items-center gap-1.5">
      <ListMusic className="opacity-70" />
      No Queued Songs
    </div>
  );
}

interface QueueEntryProps {
  pos: number | ReactNode;
  track: Track;
}

function QueueEntry({ track, pos }: QueueEntryProps) {
  const { next, toggle } = usePlayer(
    useShallow((state) => ({
      next: state.next,
      toggle: state.toggle,
    })),
  );

  return (
    <div className="flex gap-2 items-center">
      <span className="font-mono flex justify-center w-10 tabular-nums text-sm opacity-70">
        {typeof pos === "number" ? pos + 1 : pos}
      </span>
      <div className="relative group/cover">
        <Image
          src={track.savedImage || track.image}
          alt=""
          className="size-12 rounded-lg"
        >
          <Music2 className="size-1/3 opacity-70" />
        </Image>
        <Button
          size="icon-sm"
          press="none"
          onClick={typeof pos === "number" ? () => next(pos) : toggle}
          className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full opacity-0 transition-opacity duration-200 group-hover/cover:opacity-100"
        >
          <Play fill="white" />
        </Button>
      </div>
      <div className="flex justify-between items-center w-full min-w-0 gap-4">
        <div className="min-w-0 flex-1 space-y-px">
          <Link
            to="/albums/$albumId"
            className="hover:underline"
            search={{
              trackId: track.id,
            }}
            params={{ albumId: track.albumId }}
          >
            <h4 className="truncate">{track.title}</h4>
          </Link>
          <p className="opacity-70 text-sm truncate">
            {track.artists.map((a, i) => (
              <Fragment key={a.id}>
                {i > 0 && ", "}
                <Link
                  to="/artists/$artistId"
                  params={{ artistId: a.mbzid || a.id }}
                  className="hover:underline"
                >
                  {a.name}
                </Link>
              </Fragment>
            ))}
          </p>
        </div>

        <span className="text-sm opacity-70">
          {track.duration ? formatTime(track.duration / 1000) : "--:--"}
        </span>
      </div>
    </div>
  );
}

interface CurrentSongProps {
  track: Track;
}

function CurrentSong({ track }: CurrentSongProps) {
  const state = usePlayer((state) => state.state);

  return (
    <>
      <QueueEntry
        track={track}
        pos={
          state === "playing" ? (
            <MusicPlaying />
          ) : (
            <PauseIcon className="size-3.5" fill="white" stroke="white" />
          )
        }
      />
      <Separator />
    </>
  );
}
