import {
  Bell,
  ChevronLeft,
  ChevronRight,
  List,
  ListClock,
  ListMusic,
  MessageSquareQuote,
  Sidebar,
} from "lucide-react";
import { useCanGoBack, useRouter } from "@tanstack/react-router";
import { Button } from "../ui/button";
import { ButtonGroup } from "../ui/button-group";
import UserProfile from "../auth/user-profile";
import { TooltipText } from "../ui/tooltip";
import { usePanels } from "@/stores/panels";
import { useTasks } from "@/stores/tasks";
import { usePlayer } from "@/stores/player";
import { cn } from "@/lib/utils";
import useCanGoForward from "@/hooks/use-can-goforward";

export default function Header() {
  const router = useRouter();
  const canGoBack = useCanGoBack();
  const canGoForward = useCanGoForward();

  const togglePanel = usePanels((state) => state.togglePanel);
  const tasks = useTasks((state) => state.tasks);
  const queue = usePlayer((state) => state.queue);

  const isTaskRunning = Object.keys(tasks).some(
    (k) => (tasks[k]?.running.length ?? 0) > 0,
  );
  const isQueued = queue.length > 0;

  return (
    <div className="absolute top-3 left-3 right-3 pointer-events-auto flex justify-between z-10">
      <div className="inline-flex gap-2">
        <TooltipText
          text="Toggle Sidebar"
          trigger={
            <Button
              variant="outline"
              press="none"
              size="icon"
              onClick={() => togglePanel("nav")}
            >
              <Sidebar />
            </Button>
          }
        />
        <ButtonGroup>
          <TooltipText
            text="Go Back"
            trigger={
              <Button
                variant="outline"
                press="none"
                size="icon"
                onClick={() => router.history.back()}
                disabled={!canGoBack}
              >
                <ChevronLeft />
              </Button>
            }
          />
          <TooltipText
            text="Go Forward"
            trigger={
              <Button
                variant="outline"
                press="none"
                size="icon"
                onClick={() => router.history.forward()}
                disabled={!canGoForward}
              >
                <ChevronRight />
              </Button>
            }
          />
        </ButtonGroup>
      </div>
      <div className="inline-flex gap-2">
        <ButtonGroup className="rounded-full overflow-hidden border">
          <TooltipText
            text="Notifications"
            trigger={
              <Button
                variant="outline"
                className="rounded-none border-none"
                press="none"
              >
                <Bell />
              </Button>
            }
          />

          <UserProfile />
        </ButtonGroup>

        <ButtonGroup>
          <TooltipText
            text="Tasks"
            trigger={
              <Button
                variant="outline"
                press="none"
                size="icon"
                className="relative"
                onClick={() => togglePanel("tasks")}
              >
                <ListClock />
                {isTaskRunning && <Indicator />}
              </Button>
            }
          />

          <TooltipText
            text="Lyrics"
            trigger={
              <Button
                variant="outline"
                size="icon"
                press="none"
                onClick={() => togglePanel("lyrics")}
              >
                <MessageSquareQuote />
              </Button>
            }
          />
          <TooltipText
            text="Queue"
            trigger={
              <Button
                variant="outline"
                press="none"
                size="icon"
                className="relative"
                onClick={() => togglePanel("queue")}
              >
                <ListMusic />
                {isQueued && <Indicator side="right" />}
              </Button>
            }
          />
        </ButtonGroup>
      </div>
    </div>
  );
}

interface IndicatorProps {
  side?: "left" | "right";
}

function Indicator({ side = "left" }: IndicatorProps) {
  return (
    <span
      className={cn(
        "size-2.75 z-10 rounded-full bg-primary absolute -top-1 border border-input",
        side === "left" ? "-left-1" : "-right-1",
      )}
    />
  );
}
