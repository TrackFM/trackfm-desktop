import { Music2 } from "lucide-react";
import { Panel } from "../ui/panel";
import Image from "../ui/image";
import MusicPlaying from "../music-playing";
import { usePlayer } from "@/stores/player";

export default function SongPanel() {
  const song = usePlayer((state) => state.current);
  console.log(song);
  return (
    <Panel name="song" group="right" side="right" shortcut="Control+S">
      <div className="flex flex-col gap-4 mx-1">
        {song && (
          <>
            <div className="flex items-center gap-2">
              <MusicPlaying />{" "}
              <h1 className="font-tight text-lg">Now Playing</h1>
            </div>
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
              </tbody>
            </table>

            <div className="grid grid-cols-2 gap-1">
              <div className="p-2 rounded border uppercase bg-muted/50">
                {song.specs?.Format}
              </div>
              <div className="p-2 rounded border bg-muted/50">
                {song.specs?.BitRate}
              </div>
              <div className="p-2 rounded border bg-muted/50">
                {song.specs?.Channels}
              </div>
              <div className="p-2 rounded border bg-muted/50">
                {song.specs?.BitDepth}
              </div>
            </div>
          </>
        )}
      </div>
    </Panel>
  );
}
