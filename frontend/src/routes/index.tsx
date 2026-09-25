import { createFileRoute } from "@tanstack/react-router";
import { greeter } from "@/lib/utils";
import { useSession } from "@/stores/session";

export const Route = createFileRoute("/")({
  component: PageComponent,
});

function PageComponent() {
  const session = useSession((state) => state.data);
  return (
    <div className="flex flex-col mt-4">
      <h3 className="text-3xl font-bold mb-2">{greeter(session?.user.name)}</h3>
      <p className="font-light opacity-70">What are we listening to ?</p>
    </div>
  );
}
