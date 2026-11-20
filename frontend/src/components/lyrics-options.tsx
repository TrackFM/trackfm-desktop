import {
  ArrowUpRight,
  Building2Icon,
  CreditCardIcon,
  Settings2,
  WalletIcon,
} from "lucide-react";
import { Browser } from "@wailsio/runtime";
import { useCallback } from "react";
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
import type { Track } from "@services/internal/lib/player";

interface LyricsOptionsProps {
  song: Track;
}

export default function LyricsOptions({ song }: LyricsOptionsProps) {
  const geniusSearch = useCallback(() => {
    const url = new URL("search", "https://genius.com");
    url.searchParams.append(
      "q",
      `"${song?.title}" ${song?.artists?.[0] ? `"${song.artists[0].name}"` : ""}`,
    );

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
          <DropdownMenuRadioGroup value={"synced"} onValueChange={() => {}}>
            <DropdownMenuRadioItem value="plain">No Sync</DropdownMenuRadioItem>
            <DropdownMenuRadioItem value="synced">Synced</DropdownMenuRadioItem>
            <DropdownMenuRadioItem value="word-synced">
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
