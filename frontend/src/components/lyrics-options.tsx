import { Settings2 } from "lucide-react";
import { Browser } from "@wailsio/runtime";
import { useCallback, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { GetLyrics } from "@services/internal/services/player";
import { useShallow } from "zustand/shallow";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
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
import { TooltipText } from "./ui/tooltip";
import { Switch } from "./ui/switch";
import type { VariantProps } from "class-variance-authority";
import type { buttonVariants } from "./ui/button";
import type { Track } from "@services/internal/lib/player";
import type { lyricsType } from "@/stores/player";
import { usePlayer } from "@/stores/player";

interface LyricsOptionsProps extends VariantProps<typeof buttonVariants> {
  song?: Track;
  className?: string;
}

export default function LyricsOptions({
  song,
  variant = "ghost",
  size = "icon-sm",
  className,
}: LyricsOptionsProps) {
  const { type, timestamp, setLyricsType, setLyricsTimestamp } = usePlayer(
    useShallow((state) => ({
      type: state.lyrics.type,
      timestamp: state.lyrics.timestamp,
      setLyricsType: state.setLyricsType,
      setLyricsTimestamp: state.setLyricsTimestamp,
    })),
  );

  const { data: lyrics } = useQuery({
    queryFn: () => GetLyrics(song?.source.id as string, song?.id as string),
    queryKey: ["lyrics", song?.id],
  });

  const hasPlain =
    (lyrics?.plainLyrics && lyrics.plainLyrics.length > 0) ?? false;
  const hasSynced =
    (lyrics?.syncedLyrics && lyrics.syncedLyrics.length > 0) ?? false;

  useEffect(() => {
    if (hasSynced) setLyricsType("synced");
    else if (hasPlain) setLyricsType("plain");
  }, [hasPlain, hasSynced]);

  const geniusSearch = useCallback(() => {
    const title = (song?.title ?? "").replace(/\s*[([].*?[)\]]/g, "").trim();
    const artist = song?.artists?.[0]?.name ?? "";

    const url = new URL("search", "https://genius.com");
    url.searchParams.set("q", `"${title}" "${artist}"`);

    Browser.OpenURL(url.toString());
  }, [song]);

  if (!song) return null;

  return (
    <DropdownMenu>
      <TooltipText
        text="Lyrics options"
        trigger={
          <DropdownMenuTrigger
            render={
              <Button variant={variant} size={size} className={className}>
                <Settings2 />
              </Button>
            }
          />
        }
      />
      <DropdownMenuContent className="w-fit">
        <DropdownMenuGroup>
          <DropdownMenuLabel>Sync</DropdownMenuLabel>
          <DropdownMenuRadioGroup
            value={type}
            onValueChange={(v: lyricsType) => setLyricsType(v)}
          >
            <DropdownMenuRadioItem value="plain" disabled={!hasPlain}>
              No Sync
            </DropdownMenuRadioItem>
            <DropdownMenuRadioItem value="synced" disabled={!hasSynced}>
              Synced
            </DropdownMenuRadioItem>
          </DropdownMenuRadioGroup>
        </DropdownMenuGroup>
        <DropdownMenuGroup>
          <DropdownMenuLabel>Timestamp</DropdownMenuLabel>
          <DropdownMenuCheckboxItem
            disabled={!hasSynced || type === "plain"}
            checked={timestamp}
            onCheckedChange={(v) => setLyricsTimestamp(v)}
          >
            Show Timestamps
          </DropdownMenuCheckboxItem>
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
