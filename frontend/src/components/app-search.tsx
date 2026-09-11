import { Search } from "lucide-react";
import { useState } from "react";
import { useHotkey } from "@tanstack/react-hotkeys";
import { InputGroup, InputGroupAddon, InputGroupInput } from "./ui/input-group";
import { Command, CommandDialog, CommandInput } from "./ui/command";

export default function AppSearch() {
  const [open, setOpen] = useState(false);

  useHotkey("Control+K", () => setOpen((prev) => !prev));

  return (
    <>
      <InputGroup>
        <InputGroupInput placeholder="Search" />
        <InputGroupAddon align="inline-end">
          <Search />
        </InputGroupAddon>
      </InputGroup>

      <CommandDialog open={open} onOpenChange={setOpen}>
        <Command>
          <CommandInput placeholder="Search..." />
        </Command>
      </CommandDialog>
    </>
  );
}
