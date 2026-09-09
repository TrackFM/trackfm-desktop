import { Code } from "lucide-react";
import { AddFolder } from "@services/filesprovider";
import { ResetSettings } from "@services/settingsservice";
import { InitiateAuth } from "@services/authservice";
import { useRef } from "react";
import { Button } from "../ui/button";
import {
  Drawer,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from "../ui/drawer";
import { toast } from "../ui/toast";
import JsonViewer from "./json-viewer";
import { useSettings } from "@/stores/settings";
import { useTasks } from "@/stores/tasks";

export default function DevPanel() {
  const settings = useSettings((s) => s.settings);

  const taskIdRef = useRef(self.crypto.randomUUID());
  const taskId = taskIdRef.current;

  const tasks = useTasks((state) => state.tasks[taskId]);
  const queued = tasks?.queued ?? [];
  const running = tasks?.running ?? [];
  const errored = tasks?.errored ?? [];

  const handleLocalFolderSelect = () => {
    AddFolder(taskId).catch((err: Error) => {
      toast.add({
        type: "error",
        title: "Error",
        description: err.message,
      });
    });
  };

  const resetSettings = () => {
    ResetSettings().catch((err: Error) =>
      toast.add({
        type: "error",
        title: "Error",
        description: err.message,
      }),
    );
  };

  const test = () => {
    InitiateAuth().catch((err: Error) =>
      toast.add({
        type: "error",
        title: "Error",
        description: err.message,
      }),
    );
  };

  return (
    <Drawer swipeDirection="right">
      <DrawerTrigger
        render={<Button size="icon-lg" className="absolute bottom-2 right-2" />}
      >
        <Code />
      </DrawerTrigger>
      <DrawerContent floating>
        <DrawerHeader>
          <DrawerTitle className="font-mono">[DEBUG] Dev Panel</DrawerTitle>
        </DrawerHeader>
        <div className="p-4 space-y-6">
          <Button onClick={handleLocalFolderSelect}>Select Music Folder</Button>

          <div className="space-y-2">
            <h3 className="text-lg">Settings</h3>
            <JsonViewer
              style={{
                maxHeight: "30rem",
                overflow: "scroll",
              }}
              data={settings}
            />
            <Button variant="destructive" onClick={resetSettings}>
              Reset
            </Button>
          </div>
          <Button onClick={test}>test</Button>

          <div className="space-y-2">
            {tasks?.label && <h1>{tasks.label}</h1>}

            <h3 className="font-semibold">Queued ({queued.length})</h3>
            <div className="space-y-1 max-h-12 overflow-y-auto">
              {queued.map((q) => (
                <span key={q.id} className="block text-sm">
                  {q.label}
                </span>
              ))}
            </div>

            <h3 className="font-semibold">Running ({running.length})</h3>
            <div className="space-y-1">
              {running.map((r) => (
                <span key={r.id} className="block text-sm">
                  {r.label}
                </span>
              ))}
            </div>

            <h3 className="font-semibold">Errored ({errored.length})</h3>
            <div className="space-y-1">
              {errored.map((e) => (
                <span key={e.id} className="block text-sm text-red-500">
                  {e.label}
                </span>
              ))}
            </div>
          </div>
        </div>
      </DrawerContent>
    </Drawer>
  );
}
