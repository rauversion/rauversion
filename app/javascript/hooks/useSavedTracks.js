import { useMemo } from "react"
import { useInfiniteQuery } from "@tanstack/react-query"
import { get } from "@rails/request.js"
import useAuthStore from "@/stores/authStore"

// The library returns the entire queue of IDs alongside each page of artwork.
// Share that queue between the gallery, saved page and player.
export default function useSavedTracks() {
  const userId = useAuthStore(state => state.currentUser?.id)
  return useInfiniteQuery({
    queryKey: ["liked-tracks", userId, window.ENV.TENANT_ID],
    enabled: !!userId,
    initialPageParam: 1,
    queryFn: async ({ pageParam, signal }) => {
      const response = await get("/api/v1/me/liked_tracks", {
        query: { page: pageParam }, responseKind: "json", signal,
      })
      if (!response.ok) throw new Error("Failed to fetch saved tracks")
      return response.json
    },
    getNextPageParam: page => page.metadata.next_page,
    staleTime: 30_000,
    retry: 1,
  })
}

export function useSavedTrackIds() {
  const { data } = useSavedTracks()
  const ids = data?.pages[0].liked_playlist.track_ids
  return useMemo(() => ids && new Set(ids), [ids])
}
