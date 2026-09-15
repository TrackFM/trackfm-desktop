import { Outlet, createRootRoute } from "@tanstack/react-router";
import { HotkeysProvider } from "@tanstack/react-hotkeys";
import AppWrapper from "@/components/app-context";
import { Toaster } from "@/components/ui/toast";
import Player from "@/components/player";
import Header from "@/components/nav/header";
import { ScrollArea } from "@/components/ui/scroll-area";
import { PanelGroup } from "@/components/ui/panel";
import NavPanel from "@/components/panels/nav-panel";
import TasksPanel from "@/components/panels/tasks-panel";
import QueuePanel from "@/components/panels/queue-panel";

export const Route = createRootRoute({
  component: RootComponent,
});

function RootComponent() {
  return (
    <AppWrapper>
      <HotkeysProvider
        defaultOptions={{
          hotkey: { preventDefault: true },
          hotkeySequence: { timeout: 1500 },
        }}
      >
        <main className="h-dvh w-full overflow-auto flex flex-col">
          <div className="flex-1 flex m-2 min-h-0">
            <NavPanel />
            <div className="rounded-2xl bg-secondary/25 border flex-1 min-h-0 relative overflow-hidden">
              <ScrollArea className="h-full">
                <div className="flex flex-col min-h-full">
                  <Header />
                  <div className="px-3 flex-1">
                    <Outlet />
                  </div>
                  <Player />
                </div>
              </ScrollArea>
            </div>
            <PanelGroup group="right">
              <TasksPanel />
              <QueuePanel />
            </PanelGroup>
          </div>
          <Toaster />
        </main>
      </HotkeysProvider>
    </AppWrapper>
  );
}
