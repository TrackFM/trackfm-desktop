import { createFileRoute } from "@tanstack/react-router";
import { ResetSettings } from "@services/internal/services/settingsservice";
import { DatabaseX } from "lucide-react";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "@/components/ui/toast";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  MetadataCacheImageField,
  MetadataSeparatorField,
  PreferedMusicSourceField,
  PrimaryColorField,
  ShowBufferedField,
} from "@/components/settings/general";
import {
  PlayerServerBindField,
  PlayerServerPortField,
} from "@/components/settings/advanced";
import { useSettings } from "@/stores/settings";
import SourceCard from "@/components/settings/sources/source-card";
import AddSource from "@/components/settings/sources/add-source";

export const Route = createFileRoute("/settings/")({
  component: RouteComponent,
  validateSearch: z.object({
    tab: z
      .enum(["general", "playback", "sources", "advanced"])
      .default("general")
      .optional(),
  }),
});

function RouteComponent() {
  const { tab } = Route.useSearch();

  const resetSettings = () => {
    ResetSettings().catch((err: Error) =>
      toast.add({ type: "error", title: "Error", description: err.message }),
    );
  };

  return (
    <div className="flex flex-col flex-1 min-h-0 gap-4 mt-8">
      <div className="flex shrink-0 justify-between items-center pr-6">
        <h1 className="text-4xl font-semibold">Settings</h1>
        <Button variant="destructive" onClick={resetSettings}>
          Reset
        </Button>
      </div>

      <Tabs defaultValue={tab} className="flex-1 min-h-0 flex flex-col gap-4">
        <TabsList
          variant="primary"
          className="shrink-0 gap-1 group-data-horizontal/tabs:h-9"
        >
          <TabsTrigger value="general">General</TabsTrigger>
          <TabsTrigger value="playback">Playback</TabsTrigger>
          <TabsTrigger value="sources">Sources</TabsTrigger>
          <TabsTrigger value="advanced">Advanced</TabsTrigger>
        </TabsList>

        <Separator className="shrink-0" />

        <TabsContent value="general" className="flex min-h-0 flex-col">
          <GeneralSettings />
        </TabsContent>
        <TabsContent value="playback" className="flex min-h-0 flex-col" />
        <TabsContent value="sources" className="flex min-h-0 flex-col">
          <SourcesSettings />
        </TabsContent>
        <TabsContent value="advanced" className="flex min-h-0 flex-col">
          <AdvancedSettings />
        </TabsContent>
      </Tabs>
    </div>
  );
}

function GeneralSettings() {
  return (
    <ScrollArea className="flex-1 min-h-0">
      <div className="pr-3 pb-3 space-y-5">
        <h3 className="text-xl font-semibold mb-2.5">General</h3>
        <div className="space-y-2">
          <PreferedMusicSourceField />
          <PrimaryColorField />
          <ShowBufferedField />
        </div>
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
  const sources = useSettings((state) => state.settings.sources) ?? [];

  return (
    <ScrollArea className="flex-1 min-h-0">
      <div className="pr-3 pb-3 min-h-full flex flex-col gap-4">
        <div className="flex justify-between items-center">
          <div className="flex flex-col gap-2">
            <h3 className="text-xl font-semibold">Sources</h3>
            <p className="opacity-70 text-sm">Manage where your music lives</p>
          </div>
          <AddSource />
        </div>

        {sources?.length > 0 ? (
          <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,280px),1fr))] items-start gap-3">
            {sources.map((source) => (
              <SourceCard
                key={`${source.provider}-${source.id}`}
                source={source}
              />
            ))}
          </div>
        ) : (
          <div className="flex-1 flex flex-col gap-3 items-center justify-center opacity-70">
            <DatabaseX />
            <p>No sources configured</p>
          </div>
        )}
      </div>
    </ScrollArea>
  );
}

function AdvancedSettings() {
  return (
    <ScrollArea className="flex-1 min-h-0">
      <div className="pr-3 pb-3">
        <h3 className="text-xl font-semibold mb-4">Player Server</h3>
        <div className="space-y-2">
          <PlayerServerBindField />
          <PlayerServerPortField />
        </div>
      </div>
    </ScrollArea>
  );
}
