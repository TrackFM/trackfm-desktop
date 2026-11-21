import { Settings2 } from "lucide-react";
import { Browser } from "@wailsio/runtime";
import { useCallback, useEffect } from "react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "./ui/dropdown-menu";
import { Button } from "./ui/button";
import Genius from "./icons/genius";
import type { Dispatch, SetStateAction } from "react";
import type { lyricsType } from "./lyrics";
import type { Track } from "@services/internal/lib/player";

interface LyricsOptionsProps {
  song: Track;

  selectedLyricsType: lyricsType;
  setLyricsType: Dispatch<SetStateAction<lyricsType>>;

  hasPlain: boolean;
  hasSynced: boolean;
  hasWordSynced: boolean;
}

export default function LyricsOptions({
  song,
  selectedLyricsType,
  setLyricsType,
  hasPlain,
  hasSynced,
  hasWordSynced,
}: LyricsOptionsProps) {
  useEffect(() => {
    if (hasWordSynced) setLyricsType("wordsynced");
    else if (hasSynced) setLyricsType("synced");
    else if (hasPlain) setLyricsType("plain");
  }, [hasPlain, hasSynced, hasWordSynced]);

  const geniusSearch = useCallback(() => {
    const title = (song?.title ?? "").replace(/\s*[([].*?[)\]]/g, "").trim();
    const artist = song?.artists?.[0]?.name ?? "";

    const url = new URL("search", "https://genius.com");
    url.searchParams.set("q", `"${title}" "${artist}"`);

    Browser.OpenURL(url.toString());
  }, [song]);

  return (
    <DropdownMenu>
      <div className="sticky top-0 z-10 flex justify-end">
        <DropdownMenuTrigger
          render={
            <Button variant="outline" size="icon-sm" className="sticky right-0">
              <Settings2 />
            </Button>
          }
        />
      </div>
      <DropdownMenuContent className="w-fit">
        <DropdownMenuGroup>
          <DropdownMenuLabel>Sync</DropdownMenuLabel>
          <DropdownMenuRadioGroup
            value={selectedLyricsType}
            onValueChange={(v: lyricsType) => setLyricsType(v)}
          >
            <DropdownMenuRadioItem value="plain" disabled={!hasPlain}>
              No Sync
            </DropdownMenuRadioItem>
            <DropdownMenuRadioItem value="synced" disabled={!hasSynced}>
              Synced
            </DropdownMenuRadioItem>
            <DropdownMenuRadioItem value="wordsynced" disabled={!hasWordSynced}>
              Word Synced
            </DropdownMenuRadioItem>
          </DropdownMenuRadioGroup>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuGroup>
          <DropdownMenuItem onClick={geniusSearch}>
            <Genius />
            See on Genius
          </DropdownMenuItem>
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
