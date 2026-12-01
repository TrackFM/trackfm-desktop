import {
  GetAlbum,
  GetAlbums,
  GetMostPlayedTracks,
  GetRecentReleases,
  GetRecentlyAdded,
} from "@services/internal/services/player";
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

export function useAlbumsQuery(shuffle: boolean) {
  return useQuery({
    queryKey: ["albums-home", shuffle],
    queryFn: () => GetAlbums(shuffle),
    staleTime: Infinity,
  });
}

export function useRecentAlbumsQuery() {
  return useQuery({
    queryKey: ["recent-albums"],
    queryFn: GetRecentReleases,
  });
}

export function useMostPlayedTracksQuery() {
  return useQuery({
    queryKey: ["most-played-tracks"],
    queryFn: GetMostPlayedTracks,
  });
}

export function useRecentlyAddedAlbumsQuery() {
  return useQuery({
    queryKey: ["recently-added-albums"],
    queryFn: GetRecentlyAdded,
  });
}
