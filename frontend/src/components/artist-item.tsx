import { UserRound } from "lucide-react";
import type { Artist } from "@services/internal/lib/player";
import Image from "@/components/ui/image";

interface ArtistItemProps {
  artist: Artist;
}

export function ArtistItem({ artist }: ArtistItemProps) {
  return (
    <div className="flex flex-col gap-2">
      <Image
        src={artist.saved_primary ?? artist.primary_url}
        alt=""
        className="aspect-square w-full rounded-full"
      >
        <UserRound className="size-1/4 opacity-70" strokeWidth={1.25} />
      </Image>
      <p className="h-6 truncate text-center leading-6">{artist.name}</p>
    </div>
  );
}
