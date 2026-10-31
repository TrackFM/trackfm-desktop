import { Files, Ghost, Music2 } from "lucide-react";
import { Provider } from "@services/internal/lib/player";
import { Panel } from "../ui/panel";
import Image from "../ui/image";
import { JellyfinIcon } from "../icons/jellyfin-icon";
import { usePlayer } from "@/stores/player";
import { channelsLabel, toKbps } from "@/lib/utils";
import { useSettings } from "@/stores/settings";

export default function SongPanel() {
  const song = usePlayer((state) => state.current);
  const sources = useSettings((state) => state.settings.sources);

  return (
    <Panel name="song" group="right" side="right" shortcut="Control+S">
      <div className="flex flex-col gap-4 mx-1 h-full">
        {song ? (
          <>
            <h1 className="text-lg font-semibold">Now Playing</h1>
            <Image
              src={song?.savedImage ?? song?.image}
              alt=""
              className="aspect-square size-auto w-full"
            >
              <Music2 className="opacity-70 size-5" />
            </Image>

            <div className="space-y-1">
              <h3 className="text-xl font-medium">{song.title}</h3>
              <p className="text-primary">
                {song.artists?.map((a) => a.name).join(", ")}
              </p>
            </div>

            <table className="border-separate border-spacing-y-3 ">
              <tbody>
                <tr>
                  <td className="text-sm opacity-70">Album</td>
                  <td className="max-w-24 truncate text-sm text-end">
                    {song.albumTitle}
                  </td>
                </tr>
                <tr>
                  <td className="text-sm opacity-70">Year</td>
                  <td className="max-w-24 truncate text-sm text-end">
                    {new Date().getFullYear()}
                  </td>
                </tr>
                <tr>
                  <td className="text-sm opacity-70">Disc</td>
                  <td className="max-w-24 truncate text-sm text-end">
                    {song.disc}
                  </td>
                </tr>
                <tr>
                  <td className="text-sm opacity-70">Track</td>
                  <td className="max-w-24 truncate text-sm text-end">
                    {song.pos}
                  </td>
                </tr>
                <tr>
                  <td className="text-sm opacity-70">Play Count</td>
                  <td className="max-w-24 truncate text-sm text-end">
                    {song.playCount}
                  </td>
                </tr>
              </tbody>
            </table>

            <div className="grid grid-cols-2 gap-2">
              <div className="rounded-xl bg-muted/50 flex flex-col justify-center p-2">
                <p className="text-xs opacity-70">Codec</p>
                <span className="uppercase text-sm">{song.specs?.Format}</span>
              </div>
              {song.specs?.BitRate ? (
                <div className="rounded-xl bg-muted/50 flex flex-col justify-center p-2">
                  <p className="text-xs opacity-70">BitRate</p>
                  <span className="text-sm">{toKbps(song.specs?.BitRate)}</span>
                </div>
              ) : null}
              {song.specs?.Channels ? (
                <div className="rounded-xl bg-muted/50 flex flex-col justify-center p-2">
                  <p className="text-xs opacity-70">Channels</p>
                  <span className="text-sm">
                    {channelsLabel(song.specs?.Channels)}
                  </span>
                </div>
              ) : null}
              {song.specs?.SampleRate ? (
                <div className="rounded-xl bg-muted/50 flex flex-col justify-center p-2">
                  <p className="text-xs opacity-70">Sample Rate</p>
                  <span className="text-sm">
                    {song.specs?.SampleRate / 1000} kHz
                  </span>
                </div>
              ) : null}
            </div>

            <div className="space-y-2">
              <h5 className="opacity-70 text-sm">Source</h5>

              <div className="rounded-xl space-y-2 bg-muted/50 p-2">
                <div className="flex gap-2 items-center">
                  {song.source.type === Provider.Jellyfin && (
                    <JellyfinIcon className="size-5" />
                  )}
                  {song.source.type === Provider.Files && (
                    <Files className="size-5" strokeWidth={1.5} />
                  )}

                  {sources?.find((s) => s.id === song.source.id)?.name}
                </div>

                <p className="text-xs opacity-70 line-clamp-5 min-w-0 wrap-anywhere">
                  {song.source.uri}
                </p>
              </div>
            </div>
          </>
        ) : (
          <div className="text-sm opacity-70 flex flex-col h-full text-center justify-center items-center gap-1.5">
            <Ghost className="opacity-70" />
            Nothing Playing
          </div>
        )}
      </div>
    </Panel>
  );
}
