import { GetAlbums } from "@services/filesprovider";
import { Link, createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import type { Album } from "../../../bindings/trackfm/db/generated";

export const Route = createFileRoute("/albums/")({
  component: RouteComponent,
});

function RouteComponent() {
  const [albums, setAlbums] = useState<Array<Album> | null>(null);

  useEffect(() => {
    const GetLocalAlbums = async () => {
      try {
        const result = await GetAlbums();
        setAlbums(result);
      } catch (err) {
        console.log(err);
      }
    };

    GetLocalAlbums();
  }, []);

  return (
    <div className="flex flex-wrap gap-2">
      {albums?.map((a) => (
        <Link to="/albums/$albumId" key={a.id} params={{ albumId: a.id }}>
          {a.title}
        </Link>
      ))}
    </div>
  );
}
