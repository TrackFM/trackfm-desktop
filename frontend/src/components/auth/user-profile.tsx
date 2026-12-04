import { useEffect, useState } from "react";
import { Browser, Events } from "@wailsio/runtime";
import { GenerateAuthUrl } from "@services/internal/services/authservice";
import { ArrowUpRight, CircleUser } from "lucide-react";
import { useShallow } from "zustand/shallow";
import { Avatar, AvatarFallback, AvatarImage } from "../ui/avatar";
import { Button } from "../ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "../ui/dropdown-menu";
import { TooltipText } from "../ui/tooltip";
import Loader from "../icons/loader";
import { useSession } from "@/stores/session";
import { tryCatch } from "@/lib/utils";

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
      const { data } = await tryCatch(GenerateAuthUrl());
      if (data) setAuthUrl(data);
    };

    getAuthUrl();

    return () => unsub();
  }, []);

  return isPending ? (
    <Button variant="outline" className="rounded-none border-none" disabled>
      <Loader className="opacity-50" />
    </Button>
  ) : session ? (
    <DropdownMenu>
      <TooltipText
        text="User profile"
        trigger={
          <DropdownMenuTrigger
            render={
              <Button
                variant="outline"
                press="none"
                className="rounded-none border-none px-1.5"
              >
                <Avatar className="size-6">
                  <AvatarImage src={session?.user.image as string} />
                  <AvatarFallback className="text-[12px]">
                    {session?.user.name.charAt(0).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
              </Button>
            }
          />
        }
      />
      <DropdownMenuContent className="w-38" align="end" sideOffset={8}>
        <div className="flex flex-col items-center justify-center gap-2 py-2 text-center">
          <Avatar className="size-14 shrink-0">
            <AvatarImage
              src={session.user.image as string}
              alt={`${session.user.name}'s avatar`}
              className="block h-full w-full object-cover"
            />
            <AvatarFallback className="text-xl">
              {session.user.name[0]?.toUpperCase()}
            </AvatarFallback>
          </Avatar>
          <div>
            <p className="text-sm font-medium">{session?.user.name}</p>
            <p className="text-xs text-muted-foreground">
              {session.user.email}
            </p>
            <Button
              size="xs"
              className="mt-2"
              onClick={() => Browser.OpenURL("https://dev.douru.fr")}
            >
              My Account <ArrowUpRight />
            </Button>
          </div>
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  ) : (
    <Button
      variant="outline"
      className="rounded-none border-none"
      onClick={() => Browser.OpenURL(authUrl as string)}
    >
      <CircleUser />
    </Button>
  );
}
