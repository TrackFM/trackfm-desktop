import { useQuery } from "@tanstack/react-query";
import { GetLyrics } from "@services/internal/services/player";
import { Ghost } from "lucide-react";
import { useShallow } from "zustand/shallow";
import { Panel } from "../ui/panel";
import Loader from "../icons/loader";
import { Lyrics } from "../lyrics";
import LyricsOptions from "../lyrics-options";
import type { Track } from "@services/internal/lib/player";
import { usePlayer } from "@/stores/player";
import { usePanels } from "@/stores/panels";

export default function LyricsPanel() {
  const { song, fullscreen } = usePlayer(
    useShallow((state) => ({
      song: state.current,
      fullscreen: state.fullscreen,
    })),
  );

  const open = usePanels((state) => state.panels.lyrics?.open);

  const { data: songLyrics, isPending } = useQuery({
    queryFn: () => GetLyrics(song?.source.id as string, song?.id as string),
    queryKey: ["lyrics", song?.id],
  });

  return (
    <Panel name="lyrics" group="right" side="right" shortcut="Control+L">
      <div className="flex justify-between items-center mb-3">
        <h1 className="text-lg font-semibold">Lyrics</h1>
        <LyricsOptions song={song as Track} />
      </div>

      <div className="flex flex-1 min-h-0 gap-4 mx-1">
        {song && !isPending && songLyrics ? (
          <Lyrics lyrics={songLyrics} active={Boolean(open) && !fullscreen} />
        ) : isPending ? (
          <div className="flex-1 justify-center flex flex-col items-center gap-2">
            <Loader className="size-6" />
            Fetching Lyrics...
          </div>
        ) : (
          <div className="text-sm opacity-70 flex flex-col h-full text-center justify-center items-center gap-1.5">
            <Ghost className="opacity-70" />
            Nothing Playing
          </div>
        )}
      </div>
    </Panel>
  );
}
