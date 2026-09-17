import { createFileRoute } from "@tanstack/react-router";
import { greeter } from "@/lib/utils";
import { useSession } from "@/stores/session";
import AppContent from "@/components/app-content";

export const Route = createFileRoute("/")({
  component: PageComponent,
});

function PageComponent() {
  const session = useSession((state) => state.data);

  return (
    <AppContent className="flex flex-col">
      <h3 className="text-3xl font-bold">{greeter(session?.user.name)}</h3>
    </AppContent>
  );
}
