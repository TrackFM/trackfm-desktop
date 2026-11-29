import { GetAlbumTracks } from "@services/internal/services/player";
import { useQuery } from "@tanstack/react-query";

export function useTracksQuery(sourceId: string, albumId: string) {
  return useQuery({
    queryFn: () => GetAlbumTracks(sourceId, albumId),
    queryKey: ["tracks", sourceId, albumId],
    refetchOnWindowFocus: false,
  });
}
