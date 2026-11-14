import {
  ArrowDown,
  ArrowUp,
  ChevronLast,
  CornerDownLeft,
  CornerUpRight,
  Music2,
  Play,
  Search,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useHotkey } from "@tanstack/react-hotkeys";
import { useNavigate } from "@tanstack/react-router";
import { useCommandState } from "cmdk";
import { SearchItems } from "@services/internal/services/player";
import { SearchItemType } from "@services/internal/lib/player";
import { InputGroup, InputGroupAddon, InputGroupInput } from "./ui/input-group";
import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandLoading,
  CommandShortcut,
} from "./ui/command";
import Image from "./ui/image";
import { Kbd } from "./ui/kbd";
import { Button } from "./ui/button";
import { Skeleton } from "./ui/skeleton";
import type { SearchItem } from "@services/internal/lib/player";
import { useDebounce } from "@/hooks/use-debounce";
import { tryCatch } from "@/lib/utils";

export default function AppSearch() {
  const navigate = useNavigate();
  useHotkey("Control+K", () => setOpen((prev) => !prev));

  const [open, setOpen] = useState(false);
  const [value, setValue] = useState("nav:home");

  const entries = useMemo(
    () =>
      ({
        navigation: [
          {
            value: "nav:home",
            label: "Home",
            action: () => navigate({ to: "/" }),
          },
          {
            value: "nav:albums",
            label: "Albums",
            action: () => navigate({ to: "/albums" }),
          },
          {
            value: "nav:artists",
            label: "Artists",
            action: () => navigate({ to: "/artists" }),
          },
          {
            value: "nav:songs",
            label: "Songs",
            action: () => navigate({ to: "/songs" }),
          },
        ],
        player: [
          {
            value: "player:toggle",
            label: "Play / Pause",
            action: () => navigate({ to: "/" }),
          },
          {
            value: "player:next",
            label: "Next",
            action: () => navigate({ to: "/" }),
          },
          {
            value: "player:last",
            label: "Last",
            action: () => navigate({ to: "/" }),
          },
          {
            value: "player:loop",
            label: "Loop",
            action: () => navigate({ to: "/" }),
          },
        ],
      }) satisfies Record<
        string,
        Array<{ value: string; label: string; action: () => void }>
      >,
    [],
  );

  return (
    <>
      <InputGroup onClick={() => setOpen(true)}>
        <InputGroupInput placeholder="Search" />
        <InputGroupAddon align="inline-end">
          <Search />
        </InputGroupAddon>
      </InputGroup>

      <CommandDialog open={open} onOpenChange={setOpen} className="sm:max-w-lg">
        <Command
          loop
          shouldFilter={false}
          value={value}
          onValueChange={setValue}
        >
          <CommandInput placeholder="Search Anything..." />
          <CommandList className="max-h-[40vh] min-h-[20vh]">
            <CommandSearchMusic
              onSelect={() => setOpen(false)}
              setSelected={setValue}
            />

            <CommandGroup heading="Navigation" value="nav:">
              {entries.navigation.map((e) => (
                <CommandItem
                  key={e.value}
                  value={e.value}
                  onSelect={() => {
                    e.action();
                    setOpen(false);
                  }}
                >
                  {e.label}
                </CommandItem>
              ))}
            </CommandGroup>

            <CommandGroup heading="Player Actions" value="player:">
              {entries.player.map((e) => (
                <CommandItem
                  key={e.value}
                  value={e.value}
                  onSelect={() => {
                    e.action();
                    setOpen(false);
                  }}
                >
                  {e.label}
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
          <div className="flex items-center justify-between border-t px-3 py-2 -mx-1 bg-input/20 -mb-1 text-xs text-muted-foreground">
            <div className="flex items-center gap-3">
              <span className="flex items-center gap-1">
                <Kbd>
                  <ArrowUp />
                </Kbd>
                <Kbd>
                  <ArrowDown />
                </Kbd>
                to navigate
              </span>
              <span className="flex items-center gap-1">
                <Kbd>
                  <CornerDownLeft />
                </Kbd>
                select
              </span>
            </div>
            <span className="flex items-center gap-1">
              <Kbd>esc</Kbd>
              close
            </span>
          </div>
        </Command>
      </CommandDialog>
    </>
  );
}

interface CommandSearchMusicProps {
  onSelect: () => void;
  setSelected: (value: string) => void;
}

function CommandSearchMusic({
  onSelect,
  setSelected,
}: CommandSearchMusicProps) {
  const navigate = useNavigate();

  const search = useCommandState((state) => state.search);
  const debouncedSearch = useDebounce(search, 300);

  const [searching, setSearching] = useState(false);
  const [result, setResult] = useState<Array<SearchItem> | null>(null);

  useEffect(() => {
    const trimmed = search.trim();
    if (trimmed === "") {
      setResult(null);
      setSearching(false);
    } else {
      setSearching(true);
    }
  }, [search]);

  useEffect(() => {
    const trimmed = debouncedSearch.trim();
    if (trimmed === "") return;

    const searchItems = async () => {
      const { data } = await tryCatch(SearchItems(trimmed));
      if (data) setResult(data);
      setSearching(false);
    };

    searchItems();
  }, [debouncedSearch]);

  useEffect(() => {
    const first = albums[0] ?? artists[0] ?? tracks[0];
    if (first) {
      setSelected(`${first.type}:${first.id}:${first.title}`);
    } else if (search.trim() === "") setSelected("nav:home");
    else setSelected("");
  }, [result]);

  const albums =
    result?.filter((r) => r.type === SearchItemType.AlbumItem) ?? [];
  const artists =
    result?.filter((r) => r.type === SearchItemType.ArtistItem) ?? [];
  const tracks =
    result?.filter((r) => r.type === SearchItemType.TrackItem) ?? [];

  return (
    <>
      {searching && (
        <CommandLoading>
          <Skeleton className="mx-1 my-2 text-center py-8 rounded-xl">
            Searching
          </Skeleton>
        </CommandLoading>
      )}

      {!searching && result?.length === 0 && (
        <CommandEmpty>No results found.</CommandEmpty>
      )}

      {albums.length > 0 && (
        <CommandGroup heading={`Albums (${albums.length})`} value="albums:">
          {albums.map((item) => (
            <CommandItemResult
              key={`${item.type}:${item.id}`}
              onSelect={() => {
                navigate({
                  to: "/albums/$albumId",
                  params: { albumId: item.id },
                  search: {
                    sourceId: item.source.serverId,
                  },
                });
                onSelect();
              }}
              item={item}
            />
          ))}
        </CommandGroup>
      )}
      {artists.length > 0 && (
        <CommandGroup heading={`Artists (${artists.length})`} value="artists:">
          {artists.map((item) => (
            <CommandItemResult
              key={`${item.type}:${item.id}`}
              onSelect={() => {
                onSelect();
                navigate({
                  to: "/artists/$artistId",
                  params: { artistId: item.id },
                  search: {
                    sourceId: item.source.serverId,
                  },
                });
              }}
              item={item}
            />
          ))}
        </CommandGroup>
      )}
      {tracks.length > 0 && (
        <CommandGroup heading={`Tracks (${tracks.length})`} value="tracks:">
          {tracks.map((item) => (
            <CommandItemResult
              key={`${item.type}:${item.id}`}
              onSelect={() => {
                navigate({
                  to: "/albums/$albumId",
                  params: { albumId: item.album_id as string },
                  search: {
                    sourceId: item.source.serverId,
                    trackId: item.id,
                  },
                });
                onSelect();
              }}
              item={item}
            />
          ))}
        </CommandGroup>
      )}
    </>
  );
}

interface CommandItemResultProps {
  item: SearchItem;
  onSelect: () => void;
}

function CommandItemResult({ item, onSelect }: CommandItemResultProps) {
  return (
    <CommandItem
      value={`${item.type}:${item.id}:${item.title}`}
      onSelect={onSelect}
      className="h-15"
    >
      <Image src={item.image_url} alt="" className="size-12 rounded">
        <Music2 className="opacity-70 size-5" />
      </Image>
      <div className="min-w-0 w-full">
        <h1 className="truncate text-lg font-medium">{item.title}</h1>
        {item.type !== SearchItemType.ArtistItem && (
          <h3 className="texts-sm opacity-70">{item.artist_names}</h3>
        )}
      </div>
      {item.type !== SearchItemType.ArtistItem && (
        <CommandShortcut className="flex gap-1">
          <Button size="icon-sm" variant="outline">
            <Play />
          </Button>
          <Button size="icon-sm" variant="outline">
            <CornerUpRight />
          </Button>
          <Button size="icon-sm" variant="outline">
            <ChevronLast />
          </Button>
        </CommandShortcut>
      )}
    </CommandItem>
  );
}
