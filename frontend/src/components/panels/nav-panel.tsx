import { Link } from "@tanstack/react-router";
import {
  ChevronDown,
  Cog,
  GalleryVerticalEnd,
  Home,
  Info,
  Music2,
  SixteenthNotes,
  UsersRound,
} from "lucide-react";
import { useShallow } from "zustand/shallow";
import AppSearch from "../app-search";
import { Button } from "../ui/button";
import { Panel } from "../ui/panel";
import { ScrollArea } from "../ui/scroll-area";
import Image from "../ui/image";
import { TooltipText } from "../ui/tooltip";
import { usePlayer } from "@/stores/player";
import { cn } from "@/lib/utils";
import { usePanels } from "@/stores/panels";

export default function NavPanel() {
  const { togglePanel } = usePanels(
    useShallow((state) => ({
      togglePanel: state.togglePanel,
    })),
  );

  const { largeCover, song, toggleLargeCover, toggleFullscreen } = usePlayer(
    useShallow((state) => ({
      song: state.current,
      toggleLargeCover: state.toggleLargeCover,
      largeCover: state.largeCover,
      toggleFullscreen: state.toggleFullscreen,
    })),
  );

  return (
    <Panel name="nav" side="left" shortcut="Control+F">
      <div className="flex h-full min-h-0 flex-col gap-2">
        <AppSearch />
        <ScrollArea className="flex-1 min-h-0 mt-4">
          <div className="flex flex-col h-full justify-between gap-4">
            <div className="space-y-4">
              <Button
                nativeButton={false}
                variant="ghost"
                size="lg"
                className="w-full justify-start data-[status=active]:bg-primary data-[status=active]:hover:bg-primary"
                render={<Link to="/" />}
                press="scale"
              >
                <Home />
                Home
              </Button>

              <div className="space-y-1">
                <p className="text-sm opacity-70 ml-2">Library</p>
                <Button
                  nativeButton={false}
                  variant="ghost"
                  size="lg"
                  className="w-full justify-start data-[status=active]:bg-primary data-[status=active]:hover:bg-primary"
                  render={<Link to="/albums" />}
                  press="scale"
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
                  press="scale"
                >
                  <UsersRound />
                  Artists
                </Button>
                <Button
                  nativeButton={false}
                  variant="ghost"
                  size="lg"
                  className="w-full justify-start data-[status=active]:bg-primary data-[status=active]:hover:bg-primary"
                  render={<Link to="/tracks" />}
                  press="scale"
                >
                  <SixteenthNotes />
                  Songs
                </Button>
              </div>
            </div>

            <Button
              nativeButton={false}
              variant="ghost"
              size="lg"
              className="w-full justify-start data-[status=active]:bg-primary data-[status=active]:hover:bg-primary"
              render={<Link to="/settings" />}
              press="scale"
            >
              <Cog />
              Settings
            </Button>
          </div>
        </ScrollArea>

        <div className="flex gap-2.5 items-center overflow-hidden">
          <div className="relative flex-1 group/image">
            <Image
              className={cn(
                "h-62 transition-[margin-bottom] duration-200 bg-secondary hover:cursor-pointer",
                !largeCover && "-mb-64",
              )}
              src={song?.savedImage || song?.image || ""}
              alt={song?.title || "Cover"}
              onClick={toggleFullscreen}
            >
              <Music2 className="opacity-70 size-10" />
            </Image>
            <TooltipText
              text="Collapse"
              trigger={
                <Button
                  variant="secondary"
                  size="icon"
                  className="absolute top-1.5 right-1.5 group-hover/image:opacity-100 transition-opacity duration-200 opacity-0"
                  onClick={toggleLargeCover}
                >
                  <ChevronDown />
                </Button>
              }
            />
            <TooltipText
              text="Infos"
              trigger={
                <Button
                  variant="secondary"
                  size="icon"
                  className="absolute top-1.5 left-1.5 group-hover/image:opacity-100 transition-opacity duration-200 opacity-0"
                  onClick={() => togglePanel("song")}
                >
                  <Info />
                </Button>
              }
            />
          </div>
        </div>
      </div>
    </Panel>
  );
}
