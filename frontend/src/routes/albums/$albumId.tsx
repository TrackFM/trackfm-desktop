import { GetAlbumTracks } from "@services/filesprovider";
import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { z } from "zod";
import { useShallow } from "zustand/shallow";
import type { Track } from "../../../bindings/trackfm/db/generated";
import { usePlayer } from "@/stores/player";
import Image from "@/components/ui/image";

export const Route = createFileRoute("/albums/$albumId")({
  params: {
    parse: (params) => ({
      albumId: z.coerce.number().parse(params.albumId),
    }),
  },
  component: RouteComponent,
});

function RouteComponent() {
  const { albumId } = Route.useParams();
  const { playerServerUrl, devPlay } = usePlayer(
    useShallow((state) => ({
      playerServerUrl: state.playerServerUrl,
      devPlay: state.devPlay,
    })),
  );

  const [tracks, setTracks] = useState<Array<Track> | null>(null);

  useEffect(() => {
    const GetAlbumsTracks = async () => {
      try {
        const result = await GetAlbumTracks(albumId);
        setTracks(result);
      } catch (err) {
        console.log(err);
      }
    };

    GetAlbumsTracks();
  }, []);

  return (
    <div className="flex flex-col gap-1">
      {tracks?.map((t) => (
        <div
          className="flex justify-between"
          onClick={() => devPlay(`${playerServerUrl}/media/${t.id}`)}
        >
          <div className="flex gap-1">
            {t.disc_no.Int64.toString()} - {t.track_no.Int64.toString()}
          </div>
          <h3>{t.title}</h3>
          <span className="font-mono">{t.duration_ms.Int64 / 60000}</span>
        </div>
      ))}
    </div>
  );
}
