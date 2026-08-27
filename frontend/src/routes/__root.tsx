import { Outlet, createRootRoute } from "@tanstack/react-router";
import AppWrapper from "@/components/app-context";
import { Toaster } from "@/components/ui/toast";

export const Route = createRootRoute({
  component: RootComponent,
});

function RootComponent() {
  return (
    <AppWrapper>
      <main className="bg-background h-dvh">
        <Outlet />
      </main>
      <Toaster />
    </AppWrapper>
  );
}
