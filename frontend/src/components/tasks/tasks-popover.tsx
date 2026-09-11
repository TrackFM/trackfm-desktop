import {
  ArrowLeft,
  ChevronRight,
  CircleAlert,
  Hourglass,
  ListClock,
} from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "../ui/button";
import {
  Popover,
  PopoverContent,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
} from "../ui/popover";
import Loader from "../ui/loader";
import { ScrollArea } from "../ui/scroll-area";
import type { TaskGroup } from "@/stores/tasks";
import { useTasks } from "@/stores/tasks";

export default function TaskPopover() {
  const tasks = useTasks((state) => state.tasks);
  const [selected, setSelected] = useState<string | null>(null);

  const groups = Object.values(tasks);
  const groupSelected = selected ? tasks[selected] : null;

  const isRunning = Object.keys(tasks).some(
    (k) => (tasks[k]?.running.length ?? 0) > 0,
  );

  useEffect(() => {
    if (selected && !tasks[selected]) setSelected(null);
  }, [selected, tasks]);

  return (
    <Popover>
      <PopoverTrigger
        render={<Button variant="outline" size="icon" />}
        className="relative"
      >
        {isRunning && (
          <span className="size-3 z-10 rounded-full bg-primary absolute -top-1 -right-1 border border-input" />
        )}
        <ListClock />
      </PopoverTrigger>
      <PopoverContent align="start">
        <PopoverHeader>
          <PopoverTitle className="flex items-center gap-1 h-7">
            {selected && (
              <Button
                variant="ghost"
                size="icon-sm"
                onClick={() => setSelected(null)}
              >
                <ArrowLeft />
              </Button>
            )}
            {groupSelected ? (
              <span className="truncate">{groupSelected.label}</span>
            ) : (
              "Tasks"
            )}
          </PopoverTitle>
        </PopoverHeader>
        {groupSelected ? (
          <TaskContent group={groupSelected} />
        ) : groups.length > 0 ? (
          groups.map(
            (g) =>
              g && (
                <TaskTrigger
                  key={g.id}
                  group={g}
                  onClick={() => setSelected(g.id)}
                />
              ),
          )
        ) : (
          "No Tasks"
        )}
      </PopoverContent>
    </Popover>
  );
}

interface TaskTriggerPops {
  group: TaskGroup;
  onClick: () => void;
}

function TaskTrigger({ group, onClick }: TaskTriggerPops) {
  const isRunning = group.running.length > 0;
  const isErrored = group.errored.length > 0 && !isRunning;

  return (
    <Button variant="ghost" onClick={onClick} className="py-4 px-2">
      {isRunning && <Loader className="size-4" />}
      {isErrored && <CircleAlert className="size-4 text-destructive" />}

      <span className="truncate">{group.label}</span>

      <ChevronRight />
    </Button>
  );
}

interface TaskContentProps {
  group: TaskGroup;
}

function TaskContent({ group }: TaskContentProps) {
  const running = group.running;
  const queued = group.queued;
  const errored = group.errored;

  return (
    <ScrollArea className="h-65">
      <div className="space-y-1.5 pr-2">
        {running.map((r) => (
          <div key={r.id} className="flex items-center gap-1.5">
            <Loader className="size-4 shrink-0" />
            <span className="truncate">{r.label}</span>
          </div>
        ))}
        {errored.map((e) => (
          <Popover key={e.id}>
            <PopoverTrigger
              openOnHover
              render={
                <div key={e.id} className="flex items-center gap-1.5">
                  <CircleAlert className="size-4 text-destructive shrink-0" />
                  <span className="truncate">{e.label}</span>
                </div>
              }
            />
            <PopoverContent>{e.err}</PopoverContent>
          </Popover>
        ))}
        {queued.map((q) => (
          <div key={q.id} className="flex items-center gap-1.5">
            <Hourglass className="size-4 shrink-0 opacity-70" />
            <span className="truncate">{q.label}</span>
          </div>
        ))}
      </div>
    </ScrollArea>
  );
}
