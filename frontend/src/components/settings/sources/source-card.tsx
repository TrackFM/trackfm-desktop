import { Provider } from "@services/internal/lib/player";
import {
  EllipsisVertical,
  Folder,
  RotateCw,
  SquareArrowOutUpRight,
  Trash,
} from "lucide-react";
import {
  GetJellyfinServerStats,
  GetJellyfinServerStatus,
  RemoveJellyfinServer,
} from "@services/internal/services/jellyfinprovider";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Browser } from "@wailsio/runtime";
import { RevealInExplorer } from "@services/internal/services/filesprovider";
import type { MusicSource } from "@services/internal/services";
import { JellyfinIcon } from "@/components/jellyfin-icon";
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
import Loader from "@/components/ui/loader";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { toast } from "@/components/ui/toast";

interface SourceCardProps {
  source: MusicSource;
}

export default function SourceCard({ source }: SourceCardProps) {
  const isLocalFolder = source.provider === Provider.Files;
  const isJellyfin = source.provider === Provider.Jellyfin;

  const {
    data: status,
    isLoading,
    refetch,
  } = useQuery({
    queryFn: () => GetJellyfinServerStatus(source.id),
    queryKey: [source.id, "status"],
    enabled: isJellyfin,
  });

  const { data: items } = useQuery({
    queryFn: () => GetJellyfinServerStats(source.id),
    queryKey: [source.id, "stats"],
    enabled: isJellyfin,
  });

  return (
    <div className="rounded-lg bg-secondary p-3 space-y-4">
      <div className="flex justify-between items-center">
        <div className="inline-flex items-center gap-2.5">
          {isLocalFolder && <Folder className="size-6 shrink-0" />}
          {isJellyfin && <JellyfinIcon className="size-6 shrink-0" />}
          <h3 className="font-medium">{source.name}</h3>
          {isJellyfin && (
            <Tooltip>
              <TooltipTrigger
                render={
                  isLoading ? (
                    <Loader />
                  ) : (
                    <div
                      className={cn(
                        "rounded-full size-1.5",
                        status ? "bg-green-600" : "bg-destructive",
                      )}
                    />
                  )
                }
              />
              <TooltipContent>
                {isLoading ? "Fetching" : status ? "Online" : "Unreachable"}
              </TooltipContent>
            </Tooltip>
          )}
        </div>

        <SourceActions source={source} refresh={refetch} />
      </div>
      {isJellyfin && (
        <p className="opacity-70">
          {items?.albums} Albums • {items?.tracks} Tracks
        </p>
      )}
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

  const removeLocal = () => {};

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
          <Button variant="outline" size="icon-sm">
            <EllipsisVertical />
          </Button>
        }
      />
      <DropdownMenuContent className="w-40" align="start">
        <DropdownMenuGroup>
          <DropdownMenuLabel>{source.name}</DropdownMenuLabel>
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
            onClick={isJellyfin ? removeJellyfin : () => {}}
          >
            <Trash />
            Remove
          </DropdownMenuItem>
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
