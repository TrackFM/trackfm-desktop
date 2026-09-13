import { Link } from "@tanstack/react-router";
import { ArrowUpRight, Home } from "lucide-react";
import { useEffect, useState } from "react";
import { GenerateAuthUrl } from "@services/authservice";
import { Browser, Events } from "@wailsio/runtime";
import AppSearch from "./app-search";
import { Button } from "./ui/button";
import { Panel } from "./ui/panel";
import { Avatar, AvatarFallback, AvatarImage } from "./ui/avatar";
import { authClient } from "@/lib/auth-client";

export default function AppNav() {
  const [authUrl, setAuthUrl] = useState<string | null>(null);
  const { data: session, isPending, error, refetch } = authClient.useSession();

  useEffect(() => {
    const unsub = Events.On("auth:success", () => refetch());

    const getAuthUrl = async () => {
      try {
        const url = await GenerateAuthUrl();
        setAuthUrl(url);
      } catch (err) {
        console.error(err);
      }
    };
    getAuthUrl();

    return () => unsub();
  }, []);

  return (
    <Panel name="nav" side="left">
      <div className="flex h-full min-h-0 flex-col gap-6">
        <AppSearch />
        <div className="min-h-0 flex-1 overflow-y-scroll">
          <div className="space-y-2">
            <Button
              nativeButton
              variant="ghost"
              size="lg"
              className="w-full justify-start data-[status=active]:bg-primary data-[status=active]:hover:bg-primary"
              render={<Link to="/" />}
            >
              <Home />
              Home
            </Button>
            <Button
              nativeButton
              render={<Link to="/a" />}
              variant="ghost"
              className="w-full justify-start data-[status=active]:bg-primary"
            >
              <Home />
              Home
            </Button>{" "}
            <Button
              nativeButton
              render={<Link to="/" />}
              variant="ghost"
              className="w-full justify-start data-[status=active]:bg-primary"
            >
              <Home />
              Home
            </Button>
          </div>
        </div>

        {session ? (
          <div className="border border-input bg-secondary rounded p-1 flex items-center">
            <Avatar>
              <AvatarImage src={session.user.image as string} />
              <AvatarFallback>
                {session.user.name.charAt(0).toUpperCase()}
              </AvatarFallback>
            </Avatar>

            <div className="space-y-2">
              <h3 className="font-semibol text-lg">{session.user.name}</h3>
              <p className="opacity-70">{session.user.email}</p>
            </div>
          </div>
        ) : (
          authUrl && (
            <Button
              variant="outline"
              className="w-full"
              onClick={() => Browser.OpenURL(authUrl)}
            >
              Log In <ArrowUpRight />
            </Button>
          )
        )}
      </div>
    </Panel>
  );
}
