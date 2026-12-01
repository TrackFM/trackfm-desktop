import { GetAlbum } from "@services/internal/services/player";
import { queryOptions, useQuery } from "@tanstack/react-query";

export const albumQueryOptions = (albumId: string) =>
  queryOptions({
    queryFn: () => GetAlbum(albumId),
    queryKey: ["album", albumId],
    enabled: Boolean(albumId),
    refetchOnWindowFocus: false,
  });

export function useAlbumQuery(albumId: string) {
  return useQuery(albumQueryOptions(albumId));
}
