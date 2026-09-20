import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { z } from "zod";
import { useShallow } from "zustand/shallow";
import { GetAlbumTracks } from "@services/internal/services/filesprovider";
import { Play } from "lucide-react";
import { GetUrl } from "@services/internal/services/player";
import type { GetTracksFromAlbumRow } from "@services/db/generated";
import { usePlayer } from "@/stores/player";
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
  const [imgUrl, setImgUrl] = useState<string>("/image/default.png");

  useEffect(() => {
    const GetAlbumsTracks = async () => {
      try {
        console.log(albumId);
        const result = await GetAlbumTracks(albumId);
        console.log("result", result);
        setTracks(result);
      } catch (err) {
        console.log(err);
      }
    };

    GetAlbumsTracks();
  }, []);

  const firstElt = tracks?.[0];

  useEffect(() => {
    const imgPath = async () => {
      try {
        const path = await GetUrl();
        if (firstElt?.album_cache_image.Valid) {
          setImgUrl(`${path}${firstElt.album_cache_image.String}`);
        } else setImgUrl(firstElt?.album_image);
      } catch (err) {
        console.log(err);
      }
    };

    imgPath();
  }, [firstElt]);

  console.log(firstElt?.album_image, firstElt?.album_cache_image, imgUrl);

  return (
    <>
      {firstElt && (
        <div className="relative">
          <div
            className="bg-cover bg-position-[center_15%] border h-120 -mt-15 mask-[linear-gradient(to_bottom,black_0%,transparent_100%)]"
            style={{ backgroundImage: `url(${imgUrl})` }}
          />
          <div className="flex gap-3 items-center ml-3 absolute bottom-8">
            <Button className="rounded-full size-16" size="icon-lg">
              <Play fill="white" color="white" className="size-8" />
            </Button>
            <h1 className="font-bold text-6xl line-clamp-2">
              {firstElt.album_title}
            </h1>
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
                artist: t.artist_names,
                duration: t.track_duration_ms.Int64,
                img: imgUrl,
                name: t.track_title,
                url: playerServerUrl + "/audio/" + t.track_id,
              })
            }
          >
            <span>{t.track_mbzid.String}</span>
            <span>
              {t.track_disc_no.Int64} - {t.track_track_no.Int64}
            </span>
            <h3>{t.track_title}</h3>
            <span>{t.artist_names.split(",")}</span>
            <span>{t.track_path.split("/").pop()}</span>
          </div>
        ))}
      </AppContent>
    </>
  );
}
