import {
  GetAlbumTracks,
  GetAllTracks,
} from "@services/internal/services/player";
import { useQuery } from "@tanstack/react-query";

export function useTracksQuery(sourceId: string, albumId: string) {
  return useQuery({
    queryFn: () => GetAlbumTracks(sourceId, albumId),
    queryKey: ["tracks", sourceId, albumId],
    enabled: Boolean(sourceId) && Boolean(albumId),
    refetchOnWindowFocus: false,
  });
}

export function useAllTracksQuery() {
  return useQuery({
    queryFn: GetAllTracks,
    queryKey: ["all-tracks"],
  });
}
