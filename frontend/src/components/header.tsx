import {
  ChevronLeft,
  ChevronRight,
  List,
  ListClock,
  MessageSquareQuote,
  Sidebar,
} from "lucide-react";
import { useRouter } from "@tanstack/react-router";
import { Button } from "./ui/button";
import { ButtonGroup } from "./ui/button-group";
import { usePanels } from "@/stores/panels";

export default function Header() {
  const router = useRouter();
  const togglePanel = usePanels((state) => state.togglePanel);

  return (
    <div className="sticky w-full flex justify-between top-0 z-10 p-3">
      <div className="inline-flex gap-2">
        <Button
          variant="outline"
          size="icon"
          className="backdrop-blur-lg"
          onClick={() => togglePanel("nav")}
        >
          <Sidebar />
        </Button>
        <ButtonGroup>
          <Button
            variant="outline"
            size="icon"
            className="backdrop-blur-lg"
            onClick={() => router.history.back()}
          >
            <ChevronLeft />
          </Button>
          <Button
            variant="outline"
            size="icon"
            className="backdrop-blur-lg"
            onClick={() => router.history.forward()}
          >
            <ChevronRight />
          </Button>
        </ButtonGroup>
      </div>
      <div>
        <ButtonGroup>
          <Button
            variant="outline"
            size="icon"
            className="backdrop-blur-lg"
            onClick={() => togglePanel("tasks")}
          >
            <ListClock />
          </Button>
          <Button variant="outline" size="icon" className="backdrop-blur-lg">
            <MessageSquareQuote />
          </Button>
          <Button
            variant="outline"
            size="icon"
            className="backdrop-blur-lg"
            onClick={() => togglePanel("queue")}
          >
            <List />
          </Button>
        </ButtonGroup>
      </div>
    </div>
  );
}
