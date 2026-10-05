import { Settings2 } from "lucide-react";
import { ResetSettings } from "@services/internal/services/settingsservice";
import { AddFolder } from "@services/internal/services/filesprovider";
import {
  AddJellyfinServer,
  GetJellyfinServerAlbums,
  GetJellyfinServerStatus,
} from "@services/internal/services/jellyfinprovider";
import { useEffect } from "react";
import { Button } from "../ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "../ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../ui/tabs";
import { toast } from "../ui/toast";
import { ScrollArea } from "../ui/scroll-area";
import { Separator } from "../ui/separator";
import {
  MetadataCacheImageField,
  MetadataSeparatorField,
  PrimaryColorField,
} from "./fields/general";
import {
  PlayerServerBindField,
  PlayerServerPortField,
} from "./fields/advanced";
import { tryCatch } from "@/lib/utils";
import { useSettings } from "@/stores/settings";

export default function SettingsDialog() {
  const resetSettings = () => {
    ResetSettings().catch((err: Error) =>
      toast.add({ type: "error", title: "Error", description: err.message }),
    );
  };

  return (
    <Dialog>
      <DialogTrigger
        render={
          <Button variant="outline" size="icon" className="backdrop-blur-lg" />
        }
      >
        <Settings2 />
      </DialogTrigger>
      <DialogContent className="w-full sm:max-w-4xl h-[80vh] max-h-[calc(100%-3rem)] flex flex-col">
        <DialogHeader>
          <div className="flex justify-between items-center pr-6">
            <DialogTitle className="text-4xl font-semibold">
              Settings
            </DialogTitle>
            <Button variant="destructive" onClick={resetSettings}>
              Reset
            </Button>
          </div>
        </DialogHeader>
        <Tabs
          defaultValue="general"
          className="flex-1 min-h-0 flex flex-col gap-4 "
        >
          <TabsList variant="primary" className="gap-1">
            <TabsTrigger value="general">General</TabsTrigger>
            <TabsTrigger value="playback">Playback</TabsTrigger>
            <TabsTrigger value="sources">Sources</TabsTrigger>
            <TabsTrigger value="advanced">Advanced</TabsTrigger>
          </TabsList>

          <Separator />

          <TabsContent value="general" className="flex-1 min-h-0">
            <GeneralSettings />
          </TabsContent>
          <TabsContent
            value="playback"
            className="flex-1 min-h-0"
          ></TabsContent>
          <TabsContent value="sources">
            <SourcesSettings />
          </TabsContent>
          <TabsContent value="advanced" className="flex-1 min-h-0">
            <AdvancedSettings />
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}

function GeneralSettings() {
  const handleLocalFolderSelect = () => {
    AddFolder("1").catch((err: Error) => {
      toast.add({
        type: "error",
        title: "Error",
        description: err.message,
      });
    });
  };

  const setJellyfinServer = () => {
    AddJellyfinServer(
      "Helgen",
      "https://jellyfin.douru.fr",
      "demo",
      "ED021205",
    ).catch((err: Error) =>
      toast.add({ type: "error", title: "Error", description: err.message }),
    );
  };

  useEffect(() => {
    const status = async () => {
      const { data } = await tryCatch(GetJellyfinServerStatus("helgen"));
      console.log(data);
      console.log(await tryCatch(GetJellyfinServerAlbums("helgen")));
    };

    status();
  }, []);

  return (
    <ScrollArea className="h-full">
      <div className="pr-3 space-y-5">
        <h3 className="text-xl font-semibold mb-2.5">General</h3>
        <div className="space-y-2">
          <PrimaryColorField />
        </div>
        <Button onClick={setJellyfinServer}>SetJellyfinServer</Button>

        <Button onClick={handleLocalFolderSelect}>Select Music Folder</Button>

        <h3 className="text-xl font-semibold mb-2.5">Metadata</h3>
        <div className="space-y-2">
          <MetadataSeparatorField />
          <MetadataCacheImageField />
        </div>
      </div>
    </ScrollArea>
  );
}

function SourcesSettings() {
  const sources = useSettings((state) => state.settings.sources);

  const setJellyfinServer = () => {
    AddJellyfinServer(
      "Helgen",
      "https://jellyfin.douru.fr",
      "demo",
      "ED021205",
    ).catch((err: Error) =>
      toast.add({ type: "error", title: "Error", description: err.message }),
    );
  };

  useEffect(() => {
    const status = async () => {
      const { data } = await tryCatch(GetJellyfinServerStatus("helgen"));
      console.log(data);
    };

    status();
  }, []);

  return (
    <ScrollArea className="h-full">
      <div className="pr-3 space-y-5">
        <h3 className="text-xl font-semibold mb-2.5">Sources</h3>
        <div className="space-y-2">
          {sources.map((s) => (
            <div>
              <h3>{s.name}</h3>
              <h3>{s.provider}</h3>
            </div>
          ))}
        </div>
      </div>
    </ScrollArea>
  );
}

function AdvancedSettings() {
  return (
    <ScrollArea className="h-full">
      <div className="pr-3">
        <h3 className="text-xl font-semibold mb-4">Player Server</h3>
        <div className="space-y-2">
          <PlayerServerBindField />
          <PlayerServerPortField />
        </div>
      </div>
    </ScrollArea>
  );
}
