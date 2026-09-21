import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { GetAuthToken } from "@services/internal/services/authservice";
import { greeter } from "@/lib/utils";
import { useSession } from "@/stores/session";
import AppContent from "@/components/app-content";

export const Route = createFileRoute("/")({
  component: PageComponent,
});

function PageComponent() {
  const session = useSession((state) => state.data);

  const error = useSession((state) => state.error);

  const [token, setToken] = useState("");

  useEffect(() => {
    const gettoken = async () => {
      try {
        const token = await GetAuthToken();
        setToken(token);
      } catch (err) {
        setToken((err as Error).message);
      }
    };

    gettoken();
  }, []);

  return (
    <AppContent className="flex flex-col">
      <h3 className="text-3xl font-bold">{greeter(session?.user.name)}</h3>

      <pre>{JSON.stringify(session, null, 2)}</pre>
      <pre>{JSON.stringify(error, null, 2)}</pre>

      {token}
      <br />
      {window.location.origin}
    </AppContent>
  );
}
