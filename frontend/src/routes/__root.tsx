import { Outlet, createRootRouteWithContext } from "@tanstack/react-router";
import { HotkeysProvider } from "@tanstack/react-hotkeys";
import type { RouterContext } from "@/main";
import AppWrapper from "@/components/app-context";
import { Toaster } from "@/components/ui/toast";
import Player from "@/components/player/player";
import Header from "@/components/nav/header";
import { PanelGroup } from "@/components/ui/panel";
import NavPanel from "@/components/panels/nav-panel";
import TasksPanel from "@/components/panels/tasks-panel";
import QueuePanel from "@/components/panels/queue-panel";
import AppContent from "@/components/app-content";
import { TooltipProvider } from "@/components/ui/tooltip";
import SongPanel from "@/components/panels/song-panel";
import LyricsPanel from "@/components/panels/lyrics-panels";
import SongFullscreen from "@/components/song-fullscreen";

export const Route = createRootRouteWithContext<RouterContext>()({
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
        <TooltipProvider>
          <main className="h-dvh flex flex-col relative overflow-hidden">
            <div className="flex-1 flex m-2 min-h-0">
              <NavPanel />
              <div className="rounded-2xl bg-secondary/25 border flex-1 min-h-0 relative overflow-hidden flex flex-col">
                <Header />
                <AppContent>
                  <Outlet />
                </AppContent>
              </div>
              <PanelGroup group="right">
                <TasksPanel />
                <QueuePanel />
                <LyricsPanel />
                <SongPanel />
              </PanelGroup>
            </div>
            <Toaster />
            <Player />
            <SongFullscreen />
          </main>
        </TooltipProvider>
      </HotkeysProvider>
    </AppWrapper>
  );
}
