import { Link } from "@tanstack/react-router";
import { GalleryVerticalEnd, Home, UsersRound } from "lucide-react";
import AppSearch from "../app-search";
import { Button } from "../ui/button";
import { Panel } from "../ui/panel";
import UserProfile from "../auth/user-profile";

export default function NavPanel() {
  return (
    <Panel name="nav" side="left" shortcut="Control+F">
      <div className="flex h-full min-h-0 flex-col gap-6">
        <AppSearch />
        <div className="min-h-0 flex-1 overflow-y-scroll space-y-4">
          <div className="space-y-2">
            <Button
              nativeButton={false}
              variant="ghost"
              size="lg"
              className="w-full justify-start data-[status=active]:bg-primary data-[status=active]:hover:bg-primary"
              render={<Link to="/" />}
            >
              <Home />
              Home
            </Button>
          </div>

          <div className="space-y-1">
            <p className="text-sm opacity-70">Library</p>
            <Button
              nativeButton={false}
              variant="ghost"
              size="lg"
              className="w-full justify-start data-[status=active]:bg-primary data-[status=active]:hover:bg-primary"
              render={<Link to="/albums" />}
            >
              <GalleryVerticalEnd />
              Albums
            </Button>
            <Button
              nativeButton={false}
              variant="ghost"
              size="lg"
              className="w-full justify-start data-[status=active]:bg-primary data-[status=active]:hover:bg-primary"
              render={<Link to="/artists" />}
            >
              <UsersRound />
              Artists
            </Button>
            <Button
              nativeButton={false}
              variant="ghost"
              size="lg"
              className="w-full justify-start data-[status=active]:bg-primary data-[status=active]:hover:bg-primary"
              render={<Link to="/songs" />}
            >
              <GalleryVerticalEnd />
              Songs
            </Button>
          </div>
        </div>

        <UserProfile />
      </div>
    </Panel>
  );
}
