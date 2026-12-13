import { Provider } from "@services/internal/lib/player";
import {
  EllipsisVertical,
  RotateCw,
  SquareArrowOutUpRight,
  Trash,
} from "lucide-react";
import {
  GetJellyfinServerStatus,
  RemoveJellyfinServer,
  SyncJellyfin,
} from "@services/internal/services/jellyfinprovider";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Browser, Events } from "@wailsio/runtime";
import {
  RemoveLocalFolder,
  RevealInExplorer,
} from "@services/internal/services/filesprovider";
import { GetSourceStats } from "@services/internal/services/player";
import { useEffect, useState } from "react";
import type { Dispatch, SetStateAction } from "react";
import type { MusicSource } from "@services/internal/services";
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
import { cn } from "@/lib/utils";
import Loader from "@/components/icons/loader";
import { toast } from "@/components/ui/toast";
import { Skeleton } from "@/components/ui/skeleton";
import SourceIcon from "@/components/icons/source-icon";
import { usePlayer } from "@/stores/player";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

interface SourceCardProps {
  source: MusicSource;
}

export default function SourceCard({ source }: SourceCardProps) {
  const isLocalFolder = source.provider === Provider.Files;
  const isJellyfin = source.provider === Provider.Jellyfin;

  const {
    data: status,
    isPending,
    refetch: refetchStatus,
  } = useQuery({
    queryFn: () => GetJellyfinServerStatus(source.id),
    queryKey: [source.id, "status"],
    enabled: isJellyfin,
  });

  const {
    data: items,
    isLoading: isLoadingStats,
    refetch: refetchStats,
  } = useQuery({
    queryFn: () => GetSourceStats(source.id),
    queryKey: [source.id, "stats"],
  });

  useEffect(() => {
    if (source.provider !== Provider.Files) return;

    const unsub = Events.On("metadata:album:identified", () => refetchStats());

    return () => unsub();
  }, [source]);

  const providerLabel = isLocalFolder
    ? "Local folder"
    : isJellyfin
      ? "Jellyfin server"
      : "Music source";

  const statusLabel = isPending
    ? "Checking"
    : status
      ? "Online"
      : "Unreachable";

  return (
    <div className="rounded-md border bg-muted/30">
      <div className="flex items-center bg-secondary gap-2.5 px-3 border-b py-2.5 rounded-b-md">
        <SourceIcon type={source.provider} className="size-8" />

        <div className="flex-1 space-y-0.5 min-w-0">
          <h3 className="truncate text-sm font-medium">{source.name}</h3>
          <p className="truncate text-xs text-muted-foreground">
            {source.provider === Provider.Jellyfin
              ? source.url?.split("://")[1]
              : source.url}
          </p>
        </div>
        <SourceActions source={source} refresh={refetchStatus} />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5 text-xs text-muted-foreground px-3 py-2.5">
        {isJellyfin ? (
          <span className="inline-flex items-center gap-1.5">
            {isPending ? (
              <Loader className="size-3" />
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
  const [openDelete, setOpenDelete] = useState(false);

  const isLocalFolder = source.provider === Provider.Files;
  const isJellyfin = source.provider === Provider.Jellyfin;

  const { mutate: syncJellyfin } = useMutation({
    mutationFn: () => SyncJellyfin(source.id, source.name),
  });

  const openSource = async () => {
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
    <>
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
              <DropdownMenuItem onClick={() => syncJellyfin()}>
                <RotateCw />
                Resync
              </DropdownMenuItem>
            )}
          </DropdownMenuGroup>
          <DropdownMenuSeparator />
          <DropdownMenuGroup>
            <DropdownMenuItem onClick={openSource}>
              <SquareArrowOutUpRight />
              Open
            </DropdownMenuItem>
          </DropdownMenuGroup>

          <DropdownMenuSeparator />

          <DropdownMenuGroup>
            <DropdownMenuItem
              variant="destructive"
              onClick={() => setOpenDelete(true)}
            >
              <Trash />
              Remove
            </DropdownMenuItem>
          </DropdownMenuGroup>
        </DropdownMenuContent>
      </DropdownMenu>
      <DeleteDialog source={source} open={openDelete} setOpen={setOpenDelete} />
    </>
  );
}

interface DeleteDialogProps {
  source: MusicSource;
  open: boolean;
  setOpen: Dispatch<SetStateAction<boolean>>;
}

function DeleteDialog({ source, open, setOpen }: DeleteDialogProps) {
  const queryClient = useQueryClient();
  const removeFromSource = usePlayer((state) => state.removeFromSource);

  const isJellyfin = source.provider === Provider.Jellyfin;

  const { mutate: removeFolder, isPending: isPendingFolder } = useMutation({
    mutationFn: () => RemoveLocalFolder(source.id),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["album"] });
      setOpen(false);
      toast.add({
        type: "success",
        title: "Successfully removed Local files source",
        description: `Source "${source.name}" has been removed`,
      });
      removeFromSource(source.id);
    },
    onError: () => {
      setOpen(false);
      toast.add({
        type: "error",
        title: "Failed to remove Local files source",
        description: "Unable to remove Jellyfin server, please retry",
      });
    },
  });

  const { mutate: removeJellyfin, isPending: isPendingJellyfin } = useMutation({
    mutationFn: () => RemoveJellyfinServer(source.id),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["album"] });
      setOpen(false);
      toast.add({
        type: "success",
        title: "Successfully removed Jellyfin server",
        description: `Server "${source.name}" has been removed`,
      });
      removeFromSource(source.id);
    },
    onError: () => {
      toast.add({
        type: "error",
        title: "Failed to remove Jellyfin server",
        description: "Unable to remove Jellyfin server, please retry",
      });
      setOpen(false);
    },
  });

  const isPending = isPendingFolder || isPendingJellyfin;

  return (
    <AlertDialog
      open={open}
      onOpenChange={(next) => {
        if (isPending) return;
        setOpen(next);
      }}
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Are you sure ?</AlertDialogTitle>
          <AlertDialogDescription>
            This action cannot be undone. This will delete the source and all
            its data from TrackFM.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter className="py-2">
          <AlertDialogCancel disabled={isPendingFolder || isPendingJellyfin}>
            Cancel
          </AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            onClick={(e) => {
              e.preventDefault();
              if (isJellyfin) removeJellyfin();
              else removeFolder();
            }}
          >
            {isPending && <Loader className="size-3" />}
            Delete
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
