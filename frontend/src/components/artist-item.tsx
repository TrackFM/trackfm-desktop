import { UserRound } from "lucide-react";
import { Link } from "@tanstack/react-router";
import type { Artist } from "@services/internal/lib/player";
import Image from "@/components/ui/image";

interface ArtistItemProps {
  artist: Artist;
}

export function ArtistItem({ artist }: ArtistItemProps) {
  return (
    <Link
      to="/artists/$artistId"
      params={{ artistId: artist.mbzid || artist.id }}
    >
      <div className="flex flex-col gap-2">
        <Image
          src={artist.savedPrimary || artist.primaryUrl}
          alt=""
          className="aspect-square w-full rounded-full"
        >
          <UserRound className="size-1/4 opacity-70" strokeWidth={1.25} />
        </Image>
        <p className="h-6 truncate text-center leading-6">{artist.name}</p>
        {artist.mbzid}
      </div>
    </Link>
  );
}
