import { CircleAlert, Hourglass } from "lucide-react";
import { Panel } from "../ui/panel";
import Loader from "../ui/loader";
import { ScrollArea } from "../ui/scroll-area";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "../ui/accordion";
import type { TaskGroup } from "@/stores/tasks";
import { useTasks } from "@/stores/tasks";

export default function TasksPanel() {
  const tasks = useTasks((state) => state.tasks);
  const groups = Object.values(tasks);

  return (
    <Panel side="right" group="right" name="tasks">
      <div className="space-y-8">
        <h2>Tasks</h2>
        <div className="space-y-2">
          {groups.map((g) => (
            <Accordion>
              <Task group={g as TaskGroup} />
            </Accordion>
          ))}
        </div>
      </div>
    </Panel>
  );
}

interface TaskTriggerPops {
  group: TaskGroup;
}

function Task({ group }: TaskTriggerPops) {
  const running = group.running;
  const queued = group.queued;
  const errored = group.errored;

  const isRunning = running.length > 0;
  const isErrored = errored.length > 0 && !isRunning;

  return (
    <AccordionItem value={group.id} className="bg-secondary rounded-xl px-2">
      <AccordionTrigger className="gap-2 items-center w-full">
        {isRunning && <Loader className="size-4 shrink-0" />}
        {isErrored && (
          <CircleAlert className="size-4 text-destructive shrink-0" />
        )}

        <span className="truncate">{group.label}</span>
      </AccordionTrigger>
      <AccordionContent>
        <ScrollArea className="h-65">
          <div className="space-y-1.5 pr-2">
            {running.map((r) => (
              <div key={r.id} className="flex items-center gap-1.5">
                <Loader className="size-4 shrink-0" />
                <span className="truncate">{r.label}</span>
              </div>
            ))}
            {errored.map((e) => e.label)}
            {queued.map((q) => (
              <div key={q.id} className="flex items-center gap-1.5">
                <Hourglass className="size-4 shrink-0 opacity-70" />
                <span className="truncate">{q.label}</span>
              </div>
            ))}
          </div>
        </ScrollArea>
      </AccordionContent>
    </AccordionItem>
  );
}
