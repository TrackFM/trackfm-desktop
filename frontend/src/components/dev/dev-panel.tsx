import { Code } from "lucide-react";
import { AddFolder } from "@services/internal/services/filesprovider";
import { ResetSettings } from "@services/internal/services/settingsservice";
import { InitiateAuth } from "@services/internal/services/authservice";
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

export default function DevPanel() {
  const settings = useSettings((s) => s.settings);

  const taskIdRef = useRef(self.crypto.randomUUID());
  const taskId = taskIdRef.current;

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

  const testToast = () =>
    toast.add({
      type: "test",
      title: "test toast",
      description: "aaaa test",
    });

  return (
    <Drawer swipeDirection="right">
      <DrawerTrigger
        render={
          <Button size="icon-lg" className="absolute bottom-2 right-2 z-500" />
        }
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
          <Button onClick={testToast}>test toast</Button>
        </div>
      </DrawerContent>
    </Drawer>
  );
}
