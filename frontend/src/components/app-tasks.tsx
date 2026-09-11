import { Panel } from "./ui/panel";
import { useTasks } from "@/stores/tasks";

export default function AppTasks() {
  const tasks = useTasks((state) => state.tasks);

  const groups = Object.values(tasks);

  console.log(groups);

  return (
    <Panel side="right" group="right" name="tasks">
      <div className="space-y-8">
        <h2>Tasks</h2>
        <div className="space-y-2"></div>
      </div>
    </Panel>
  );
}
