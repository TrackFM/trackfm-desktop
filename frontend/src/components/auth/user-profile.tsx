import { useEffect, useState } from "react";
import { Browser, Events } from "@wailsio/runtime";
import { GenerateAuthUrl } from "@services/internal/services/authservice";
import { ArrowUpRight } from "lucide-react";
import { useShallow } from "zustand/shallow";
import { Avatar, AvatarFallback, AvatarImage } from "../ui/avatar";
import { Skeleton } from "../ui/skeleton";
import { Button } from "../ui/button";
import { useSession } from "@/stores/session";

export default function UserProfile() {
  const { session, isPending, refetch } = useSession(
    useShallow((state) => ({
      session: state.data,
      isPending: state.isPending,
      refetch: state.refetch,
    })),
  );

  const [authUrl, setAuthUrl] = useState<string | null>(null);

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
    <div className="border border-input bg-input/30 p-2 flex items-center gap-3 overflow-hidden rounded-lg">
      {isPending ? (
        <UserProfileSkeleton />
      ) : session ? (
        <>
          <Avatar size="lg">
            <AvatarImage src={session.user.image as string} />
            <AvatarFallback>
              {session.user.name.charAt(0).toUpperCase()}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0 flex-1">
            <h3 className="font-semibold truncate">{session.user.name}</h3>
            <p className="opacity-70 text-xs truncate">{session.user.email}</p>
          </div>
        </>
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
  );
}

function UserProfileSkeleton() {
  return (
    <>
      <Skeleton className="rounded-full size-10 shrink-0" />
      <div className="w-full space-y-2">
        <Skeleton className="h-5.5 w-20" />
        <Skeleton className="h-4.5 w-full" />
      </div>
    </>
  );
}
