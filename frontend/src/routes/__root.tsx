import { Outlet, createRootRoute } from "@tanstack/react-router";
import AppWrapper from "@/components/app-context";
import { Toaster } from "@/components/ui/toast";

export const Route = createRootRoute({
  component: RootComponent,
});

function RootComponent() {
  return (
    <main className="bg-background h-dvh">
      <AppWrapper>
        <Outlet />
        <Toaster />
      </AppWrapper>
    </main>
  );
}
