import { GetAlbums } from "@services/filesprovider";
import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import type { Album } from "../../bindings/trackfm/db/generated";
import Image from "@/components/ui/image";

export const Route = createFileRoute("/")({
  component: PageComponent,
});

function PageComponent() {
  const [albums, setAlbums] = useState<Array<Album> | null>(null);

  const GetLocalAlbums = async () => {
    try {
      const result = await GetAlbums();
      setAlbums(result as Array<Album>);
    } catch (err) {
      console.log(err);
    }
  };

  useEffect(() => {
    GetLocalAlbums();
  }, []);

  return (
    <div className="flex flex-wrap">
      {albums?.slice(0, 12).map((a) => (
        <Image src={a.image_url} alt={a.title} className="size-24" />
      ))}
    </div>
  );
}
