import { CircleAlert, Hourglass, ListPlus, Logs } from "lucide-react";
import { Panel } from "../ui/panel";
import Loader from "../icons/loader";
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
      <div className="space-y-8 h-full">
        <h1 className="text-lg font-semibold">Tasks</h1>
        <div className="space-y-2 h-full">
          {groups.length > 0 ? (
            groups.map((g) => (
              <Accordion>
                <Task group={g as TaskGroup} />
              </Accordion>
            ))
          ) : (
            <div className="text-sm opacity-70 flex flex-col h-full text-center justify-center items-center gap-1.5">
              <ListPlus className="opacity-70" />
              No Tasks
            </div>
          )}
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

  const isRunning = running.length > 0 || queued.length > 0;
  const isErrored = errored.length > 0 && !isRunning;

  return (
    <AccordionItem value={group.id} className="bg-secondary rounded-xl px-2">
      <AccordionTrigger className="gap-2 items-center w-full">
        {isRunning && <Logs className="size-4 shrink-0" />}
        {isErrored && (
          <CircleAlert className="size-4 text-destructive shrink-0" />
        )}

        <span className="truncate">{group.label}</span>
      </AccordionTrigger>
      <AccordionContent>
        <ScrollArea className="**:data-[slot=scroll-area-viewport]:max-h-60">
          <div className="space-y-1.5 pr-2">
            {running.map((r) => (
              <div key={r.id} className="flex items-center gap-1.5">
                <Loader className="size-4 shrink-0" />
                <span className="truncate">{r.label}</span>
              </div>
            ))}
            {/* TODO better display for errors */}
            {errored.map((e) => (
              <div className="text-sm text-destructive">
                <p>{e.label}</p>
                <p>{e.err}</p>
              </div>
            ))}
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
