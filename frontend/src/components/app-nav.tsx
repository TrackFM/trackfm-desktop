import { Link } from "@tanstack/react-router";
import { Home } from "lucide-react";
import AppSearch from "./app-search";
import { Button } from "./ui/button";
import { Panel } from "./ui/panel";

export default function AppNav() {
  return (
    <Panel name="nav" side="left">
      <div className="space-y-8">
        <AppSearch />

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
    </Panel>
  );
}
