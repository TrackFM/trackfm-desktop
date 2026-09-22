import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { z } from "zod";
import { useShallow } from "zustand/shallow";
import { GetAlbumTracks } from "@services/internal/services/filesprovider";
import { Play } from "lucide-react";
import { GetUrl } from "@services/internal/services/player";
import { format, parseISO } from "date-fns";
import { subsetConfig } from "cn/compiler";
import type { GetTracksFromAlbumRow } from "@services/db/generated";
import { usePlayer } from "@/stores/player";
import AppContent from "@/components/app-content";
import { Button } from "@/components/ui/button";
import Image from "@/components/ui/image";
import { cn, formatTime } from "@/lib/utils";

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
  const { playerServerUrl, devPlay, current } = usePlayer(
    useShallow((state) => ({
      current: state.current,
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
        const result = await GetAlbumTracks(albumId);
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
        if (firstElt?.album_cached_image) {
          setImgUrl(`${path}/image/${firstElt.album_mbzid.String}`);
        } else setImgUrl(firstElt?.album_image);
      } catch (err) {
        console.log(err);
      }
    };

    imgPath();
  }, [firstElt]);

  return (
    <>
      {firstElt && (
        <div className="relative shrink-0 -mt-15 overflow-y-clip -mx-3">
          <div
            className="bg-cover bg-position-[center_15%] border h-100 @xl/app-content:blur-3xl mask-[linear-gradient(to_bottom,black_0%,transparent_100%)]"
            style={{ backgroundImage: `url(${imgUrl})` }}
          />
          <div className="gap-6 absolute bottom-12 hidden @xl/app-content:flex">
            <Image src={imgUrl} alt="cover" className="size-64 ml-3 shrink-0" />

            <div className="flex flex-col gap-4">
              <div className="flex flex-col justify-end flex-1">
                <h1 className="font-bold line-clamp-2 text-5xl mb-2">
                  {firstElt.album_title}
                </h1>
                <h1 className="line-clamp-2 text-2xl mb-1">
                  {firstElt.album_artist_names}
                </h1>
                <p className="opacity-70">
                  {firstElt.album_released_date.Valid &&
                  firstElt.album_released_date.String != "0"
                    ? format(
                        parseISO(firstElt.album_released_date.String),
                        "d MMM yyyy",
                      )
                    : "-"}{" "}
                  • {tracks.length} track{tracks.length > 1 ? "s" : null} •{" "}
                  {formatTime(
                    tracks.reduce((a, b) => a + b.track_duration_ms.Int64, 0) /
                      1000,
                  )}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Button className="h-10 font-semibold px-12">Play</Button>
                <Button className="h-10 font-semibold px-12">Shuffle</Button>
              </div>
            </div>
          </div>

          <div className="flex absolute items-center gap-6 bottom-6 @xl/app-content:hidden ml-3">
            <Button className="size-16 rounded-full" size="icon-lg">
              <Play fill="white" stroke="white" className="size-8" />
            </Button>

            <div className="space-y-px">
              <h3 className="text-2xl font-bold">{firstElt.album_title}</h3>
              <h4 className="font-semibold opacity-70">
                {firstElt.album_artist_names.split(",").join(", ")}
              </h4>
            </div>
          </div>
        </div>
      )}
      <table className="w-full border-separate border-spacing-y-4">
        <tbody>
          {tracks?.map((t) => (
            <tr
              key={t.track_id}
              className={cn(
                "hover:cursor-pointer",
                current?.name == t.track_title && "text-primary",
              )}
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
              <td className="font-mono w-12">
                {current?.name == t.track_title ? (
                  <Play className="size-5 -ml-0.5" fill="var(--primary)" />
                ) : (
                  t.track_track_no.Int64
                )}
              </td>

              <td>{t.track_title}</td>

              <td>{t.artist_names.split(",").join(", ")}</td>

              <td className="text-right pr-4 whitespace-nowrap">
                {formatTime(t.track_duration_ms.Int64 / 1000)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {firstElt && (
        <p className="opacity-70 text-sm text-end block @xl/app-content:hidden">
          {firstElt.album_released_date.Valid &&
          firstElt.album_released_date.String != "0"
            ? format(
                parseISO(firstElt.album_released_date.String),
                "d MMM yyyy",
              )
            : "-"}{" "}
          • {tracks.length} track{tracks.length > 1 ? "s" : null} •{" "}
          {formatTime(
            tracks.reduce((a, b) => a + b.track_duration_ms.Int64, 0) / 1000,
          )}
        </p>
      )}
    </>
  );
}
