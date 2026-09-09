import { Outlet, createRootRoute } from "@tanstack/react-router";
import AppWrapper from "@/components/app-context";
import { Toaster } from "@/components/ui/toast";
import Player from "@/components/player";
import Header from "@/components/header";

export const Route = createRootRoute({
  component: RootComponent,
});

function RootComponent() {
  return (
    <main className="h-dvh w-full overflow-hidden flex flex-col">
      <AppWrapper>
        <div className="flex-1 flex flex-col">
          <Header />
          <div className="flex-1 overflow-y-auto">
            <Outlet />
          </div>
          <Player />
        </div>
        <Toaster />
      </AppWrapper>
    </main>
  );
}
