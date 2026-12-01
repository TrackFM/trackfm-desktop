import { Bell, BellRing } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { GetNotifications } from "@services/internal/services/notificationsservice";
import { useEffect } from "react";
import { Events } from "@wailsio/runtime";
import { Button } from "./ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "./ui/dropdown-menu";
import { TooltipText } from "./ui/tooltip";

export default function Notifications() {
  const { data, refetch } = useQuery({
    queryFn: GetNotifications,
    queryKey: ["notifcations"],
  });

  useEffect(() => {
    const unsub = Events.On("notifications:new", () => refetch());

    return () => unsub();
  }, []);

  const hasUnread = data?.some((n) => !n.is_read);

  return (
    <DropdownMenu
      onOpenChange={(open) => {
        if (open) {
          // readall notif ?
        }
      }}
    >
      <TooltipText
        text="Notifications"
        trigger={
          <DropdownMenuTrigger
            render={
              <Button
                variant="outline"
                className="rounded-none border-none relative"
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
        className="p-2 w-full max-w48"
      >
        {data?.map((n) => (
          <div className="space-y-1 font-light">
            <h3 className="text-sm">{n.title}</h3>
            <p className="text-xs opacity-70 wrap-break-word">
              {n.description}
            </p>
          </div>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
