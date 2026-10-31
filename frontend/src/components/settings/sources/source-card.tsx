import { Provider } from "@services/internal/lib/player";
import {
  EllipsisVertical,
  Files,
  FolderOpen,
  Music2,
  RotateCw,
  SquareArrowOutUpRight,
  Trash,
} from "lucide-react";
import {
  GetJellyfinServerStatus,
  RemoveJellyfinServer,
} from "@services/internal/services/jellyfinprovider";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Browser } from "@wailsio/runtime";
import {
  RemoveLocalFolder,
  RevealInExplorer,
} from "@services/internal/services/filesprovider";
import { GetSourceStats } from "@services/internal/services/player";
import type { MusicSource } from "@services/internal/services";
import { JellyfinIcon } from "@/components/icons/jellyfin-icon";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn, tryCatch } from "@/lib/utils";
import Loader from "@/components/icons/loader";
import { toast } from "@/components/ui/toast";
import { Skeleton } from "@/components/ui/skeleton";
import { Separator } from "@/components/ui/separator";

interface SourceCardProps {
  source: MusicSource;
}

export default function SourceCard({ source }: SourceCardProps) {
  const isLocalFolder = source.provider === Provider.Files;
  const isJellyfin = source.provider === Provider.Jellyfin;

  const {
    data: status,
    isFetching,
    refetch,
  } = useQuery({
    queryFn: () => GetJellyfinServerStatus(source.id),
    queryKey: [source.id, "status"],
    enabled: isJellyfin,
  });

  const { data: items, isLoading: isLoadingStats } = useQuery({
    queryFn: () => GetSourceStats(source.id, source.provider),
    queryKey: [source.id, "stats"],
  });

  const providerLabel = isLocalFolder
    ? "Local folder"
    : isJellyfin
      ? "Jellyfin server"
      : "Music source";

  const statusLabel = isFetching
    ? "Checking"
    : status
      ? "Online"
      : "Unreachable";

  return (
    <div className="rounded-md border bg-secondary px-3 py-2.5">
      <div className="flex items-center gap-2.5">
        <span className="shrink-0 text-muted-foreground">
          {isLocalFolder ? (
            <FolderOpen
              className="size-5"
              strokeWidth={1.5}
              aria-hidden="true"
            />
          ) : isJellyfin ? (
            <JellyfinIcon className="size-8" />
          ) : (
            <Files className="size-8" strokeWidth={1.5} />
          )}
        </span>

        <div className="flex-1 sapce-y-0.5 min-w-0">
          <h3 className="truncate text-sm font-medium">{source.name}</h3>
          <p className="truncate text-xs text-muted-foreground">
            {source.url || providerLabel}
          </p>
        </div>

        <SourceActions source={source} refresh={refetch} />
      </div>

      <Separator className="my-3.5" />

      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5 text-xs text-muted-foreground">
        {isJellyfin ? (
          <span className="inline-flex items-center gap-1.5">
            {isFetching ? (
              <Loader className="size-3" aria-hidden="true" />
            ) : (
              <span
                className={cn(
                  "size-2 rounded-xs",
                  status ? "bg-emerald-500" : "bg-destructive",
                )}
              />
            )}
            {statusLabel}
          </span>
        ) : (
          <span>{providerLabel}</span>
        )}

        {isLoadingStats ? (
          <Skeleton className="h-3 w-28" />
        ) : (
          <div className="flex flex-wrap items-center gap-x-1.5 gap-y-1 tabular-nums">
            <div className="flex gap-1">
              <p className="text-foreground/80">{items?.albums ?? "—"}</p>
              <p>Albums</p>
            </div>
            <div className="flex gap-1">
              <p className="text-foreground/80">
                {items?.tracks.toLocaleString() ?? "—"}
              </p>

              <p>Tracks</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

interface SourceActionsProps extends SourceCardProps {
  refresh: () => void;
}

function SourceActions({ source, refresh }: SourceActionsProps) {
  const queryClient = useQueryClient();

  const isLocalFolder = source.provider === Provider.Files;
  const isJellyfin = source.provider === Provider.Jellyfin;

  const { mutate } = useMutation({
    mutationFn: () => RemoveLocalFolder(source.id),
    // TODO: invalidate albums queries
  });

  const removeJellyfin = async () => {
    const { error } = await tryCatch(RemoveJellyfinServer(source.id));

    if (error) {
      toast.add({
        type: "error",
        title: "Failed to remove Jellyfin server",
        description: "Unable to remvoe Jellyfin server, please retry",
      });
    } else {
      toast.add({
        type: "success",
        title: "Successfully removed Jellyfin server",
        description: `Server "${source.name}" has been removed`,
      });
      await queryClient.invalidateQueries({
        queryKey: ["albums-home"],
        refetchType: "all",
      });
    }
  };

  const open = async () => {
    switch (source.provider) {
      case Provider.Files:
        await RevealInExplorer(source.url as string);
        break;
      case Provider.Jellyfin:
        Browser.OpenURL(source.url as string);
        break;
    }
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            variant="outline"
            size="icon-sm"
            aria-label={`Actions for ${source.name}`}
          >
            <EllipsisVertical />
          </Button>
        }
      />
      <DropdownMenuContent className="w-44" align="end">
        <DropdownMenuGroup>
          <DropdownMenuLabel className="truncate" title={source.name}>
            {source.name}
          </DropdownMenuLabel>
          {isLocalFolder && (
            <DropdownMenuItem>
              <RotateCw /> Rescan
            </DropdownMenuItem>
          )}
          {isJellyfin && (
            <DropdownMenuItem onClick={refresh}>
              <RotateCw />
              Refresh
            </DropdownMenuItem>
          )}
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuGroup>
          <DropdownMenuItem onClick={open}>
            <SquareArrowOutUpRight />
            Open
          </DropdownMenuItem>
        </DropdownMenuGroup>

        <DropdownMenuSeparator />

        <DropdownMenuGroup>
          <DropdownMenuItem
            variant="destructive"
            onClick={isJellyfin ? removeJellyfin : () => mutate()}
          >
            <Trash />
            Remove
          </DropdownMenuItem>
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
