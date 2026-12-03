import { Bell, BellOff, BellRing } from "lucide-react";
import { useMutation, useQuery } from "@tanstack/react-query";
import {
  GetNotifications,
  ReadAllNotification,
} from "@services/internal/services/notificationsservice";
import { useEffect } from "react";
import { Events } from "@wailsio/runtime";
import { formatDistanceToNowStrict } from "date-fns";
import { Button } from "./ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "./ui/dropdown-menu";
import { TooltipText } from "./ui/tooltip";
import { ScrollArea } from "./ui/scroll-area";
import type { Notification } from "@services/db/generated/models";
import { cn } from "@/lib/utils";

export default function Notifications() {
  const { data, refetch } = useQuery({
    queryFn: GetNotifications,
    queryKey: ["notifications"],
  });

  const { mutate } = useMutation({
    mutationFn: ReadAllNotification,
    onSuccess: () => refetch(),
  });

  useEffect(() => {
    const unsub = Events.On("notifications:new", () => refetch());

    return () => unsub();
  }, []);

  const notifications = data ?? [];
  const hasUnread = notifications.some((n) => !n.is_read);

  return (
    <DropdownMenu>
      <TooltipText
        text="Notifications"
        trigger={
          <DropdownMenuTrigger
            render={
              <Button
                variant="outline"
                className="rounded-none border-none"
                press="none"
              >
                {hasUnread ? <BellRing fill="white" /> : <Bell />}
              </Button>
            }
          />
        }
      />
      <DropdownMenuContent
        align="end"
        sideOffset={8}
        className="w-80 max-h-[min(28rem,var(--available-height))] p-0"
      >
        <div className="flex items-center justify-between gap-2 px-3 py-2 border-b sticky top-0 z-10 bg-popover">
          <h3 className="text-sm font-medium">Notifications</h3>
          <Button
            variant="ghost"
            size="xs"
            disabled={!hasUnread}
            onClick={() => mutate()}
          >
            Read All
          </Button>
        </div>

        {notifications.length > 0 ? (
          <ScrollArea>
            <div className="p-1 space-y-0.5">
              {notifications.map((n) => (
                <NotificationItem key={n.id} notification={n} />
              ))}
            </div>
          </ScrollArea>
        ) : (
          <div className="flex flex-col items-center justify-center gap-1.5 py-10 text-center">
            <div className="flex size-10 items-center justify-center rounded-xl bg-muted">
              <BellOff className="size-4 opacity-70" />
            </div>
            <p className="text-sm font-light mt-1">No notifications</p>
          </div>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

interface NotificationItemProps {
  notification: Notification;
}

function NotificationItem({ notification: n }: NotificationItemProps) {
  return (
    <div
      className={cn(
        "flex gap-2.5 px-2 py-2 rounded-md",
        !n.is_read && "bg-primary/10",
      )}
    >
      <div className="flex size-7 shrink-0 items-center justify-center">
        <Bell className="size-4" />
      </div>

      <div className="flex-1 min-w-0 space-y-1">
        <div className="flex justify-between items-center gap-2">
          <p className="truncate text-sm font-medium">{n.title}</p>

          <p className="text-xxs text-muted-foreground/70">
            {formatDistanceToNowStrict(n.created_at, { addSuffix: true })}
          </p>
        </div>
        <p
          className="line-clamp-2 text-xs text-muted-foreground break-all"
          title={n.description}
        >
          {n.description}
        </p>
      </div>
    </div>
  );
}
