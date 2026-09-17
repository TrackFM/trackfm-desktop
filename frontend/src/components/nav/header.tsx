import {
  Bell,
  ChevronLeft,
  ChevronRight,
  List,
  ListClock,
  MessageSquareQuote,
  Settings2,
  Sidebar,
} from "lucide-react";
import { useRouter } from "@tanstack/react-router";
import { Button } from "../ui/button";
import { ButtonGroup } from "../ui/button-group";
import DialogSettings from "../settings/settings-dialog";
import SettingsDialog from "../settings/settings-dialog";
import { usePanels } from "@/stores/panels";
import { useTasks } from "@/stores/tasks";

export default function Header() {
  const router = useRouter();
  const togglePanel = usePanels((state) => state.togglePanel);
  const tasks = useTasks((state) => state.tasks);
  const isTaskRunning = Object.keys(tasks).some(
    (k) => (tasks[k]?.running.length ?? 0) > 0,
  );

  return (
    <div className="sticky w-full flex justify-between top-0 z-10 p-3">
      <div className="inline-flex gap-2">
        <Button
          variant="outline"
          size="icon"
          className="backdrop-blur-lg"
          onClick={() => togglePanel("nav")}
        >
          <Sidebar />
        </Button>
        <ButtonGroup>
          <Button
            variant="outline"
            size="icon"
            className="backdrop-blur-lg"
            onClick={() => router.history.back()}
          >
            <ChevronLeft />
          </Button>
          <Button
            variant="outline"
            size="icon"
            className="backdrop-blur-lg"
            onClick={() => router.history.forward()}
          >
            <ChevronRight />
          </Button>
        </ButtonGroup>
        <SettingsDialog />
      </div>
      <div className="inline-flex gap-2">
        <Button variant="outline" size="icon" className="rounded-full">
          <Bell />
        </Button>

        <ButtonGroup>
          <Button
            variant="outline"
            size="icon"
            className="backdrop-blur-lg"
            onClick={() => togglePanel("tasks")}
          >
            <ListClock />
            {isTaskRunning && (
              <span className="size-3 z-10 rounded-full bg-primary absolute -top-1 -left-1 border border-input" />
            )}
          </Button>
          <Button variant="outline" size="icon" className="backdrop-blur-lg">
            <MessageSquareQuote />
          </Button>
          <Button
            variant="outline"
            size="icon"
            className="backdrop-blur-lg"
            onClick={() => togglePanel("queue")}
          >
            <List />
          </Button>
        </ButtonGroup>
      </div>
    </div>
  );
}
