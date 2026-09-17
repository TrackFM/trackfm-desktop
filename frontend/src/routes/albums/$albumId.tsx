import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { z } from "zod";
import { useShallow } from "zustand/shallow";
import { GetAlbumTracks } from "@services/internal/services/filesprovider";
import { useHotkey } from "@tanstack/react-hotkeys";
import { Play } from "lucide-react";
import type { GetTracksFromAlbumRow } from "@services/db/generated";
import { usePlayer } from "@/stores/player";
import Image from "@/components/ui/image";
import AppContent from "@/components/app-content";
import { Button } from "@/components/ui/button";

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

  const [tracks, setTracks] = useState<Array<GetTracksFromAlbumRow> | null>(
    null,
  );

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

  const firstElt = tracks?.[0];

  return (
    <>
      {firstElt && (
        <div className="relative">
          <div
            className="bg-cover bg-position-[center_15%] border h-120 -mt-15 mask-[linear-gradient(to_bottom,black_0%,transparent_100%)]"
            style={{ backgroundImage: `url(${firstElt.album_image_url})` }}
          />
          <div className="flex gap-3 items-center ml-3 absolute bottom-8">
            <Button className="rounded-full size-16" size="icon-lg">
              <Play fill="white" color="white" className="size-8" />
            </Button>
            <h1 className="font-bold text-6xl">{firstElt.album_title}</h1>
          </div>
        </div>
      )}
      <AppContent className="flex flex-col gap-1">
        {tracks?.map((t) => (
          <div
            className="flex justify-between"
            onClick={() =>
              devPlay({
                album: t.album_title,
                artist: t.artist_name,
                duration: t.track_duration_ms.Int64,
                img: firstElt?.album_image_url,
                name: t.track_title,
                url: playerServerUrl + "/media/" + t.track_id,
              })
            }
          >
            <h3>{t.track_title}</h3>
            <span>{t.track_path}</span>
          </div>
        ))}
      </AppContent>
    </>
  );
}
