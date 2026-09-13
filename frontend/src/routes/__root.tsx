import { Outlet, createRootRoute } from "@tanstack/react-router";
import { HotkeysProvider } from "@tanstack/react-hotkeys";
import AppWrapper from "@/components/app-context";
import { Toaster } from "@/components/ui/toast";
import Player from "@/components/player";
import Header from "@/components/header";
import AppNav from "@/components/app-nav";
import { ScrollArea } from "@/components/ui/scroll-area";
import AppTasks from "@/components/app-tasks";
import AppQueue from "@/components/app-queue";
import { PanelGroup } from "@/components/ui/panel";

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
          <div className="flex-1 flex m-2">
            <AppNav />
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
              <AppTasks />
              <AppQueue />
            </PanelGroup>
          </div>
          <Toaster />
        </main>
      </HotkeysProvider>
    </AppWrapper>
  );
}
