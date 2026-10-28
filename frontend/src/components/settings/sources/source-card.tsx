import { Provider } from "@services/internal/lib/player";
import {
  EllipsisVertical,
  FolderOpen,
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
import { Separator } from "@/components/ui/separator";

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
    queryFn: () => GetSourceStats(source.id, source.provider),
    queryKey: [source.id, "stats"],
  });

  return (
    <div className="rounded-lg bg-secondary p-3 space-y-2">
      <div className="flex justify-between items-center">
        <div className="inline-flex items-center gap-3">
          {isLocalFolder && (
            <FolderOpen className="size-8 shrink-0" strokeWidth={1} />
          )}
          {isJellyfin && <JellyfinIcon className="size-8 shrink-0" />}
          <div className="flex flex-col">
            <div className="inline-flex gap-3 items-center">
              <h3 className="font-medium text-base">{source.name}</h3>
              {isJellyfin && (
                <Tooltip>
                  <TooltipTrigger
                    render={
                      isLoading ? (
                        <Loader />
                      ) : (
                        <div
                          className={cn(
                            "size-2 rounded-xs",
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
            <p className="opacity-70 text-sm">
              {isLocalFolder
                ? "Local folder"
                : isJellyfin
                  ? "Jellyfin server"
                  : null}
            </p>
          </div>
        </div>

        <SourceActions source={source} refresh={refetch} />
      </div>

      <Separator />

      <p className="opacity-70">
        {items?.albums} Albums • {items?.tracks} Tracks
      </p>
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
