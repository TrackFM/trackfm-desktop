import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "./ui/dialog";
import type { Source } from "@services/internal/lib/player";
import type { PropsWithChildren } from "react";

interface SourceDialogProps extends PropsWithChildren {
  albumName: string;
  sources: Array<Source>;
}

export default function SourceDialog({
  albumName,
  sources,
  children,
}: SourceDialogProps) {
  return (
    <Dialog>
      <DialogTrigger render={<>{children}</>} />
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Sources for {albumName}</DialogTitle>
        </DialogHeader>

        {sources.map((s) => (
          <div className="p-2 border rounded">{s.type}</div>
        ))}
      </DialogContent>
    </Dialog>
  );
}
