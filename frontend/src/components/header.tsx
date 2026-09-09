import TaskPopover from "./tasks/tasks-popover";

export default function Header() {
  return (
    <div className="w-full border-b border-muted p-3 h-22 flex justify-between">
      <TaskPopover />
    </div>
  );
}
