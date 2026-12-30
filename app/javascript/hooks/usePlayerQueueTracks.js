import { useContext } from "react"
import { get } from "@rails/request.js"
import { QueryClient, QueryClientContext, useQuery } from "@tanstack/react-query"
import useAudioStore from "@/stores/audioStore"
import useAuthStore from "@/stores/authStore"

// Stimulus also mounts the queue outside the React app's QueryClientProvider.
const standaloneClient = new QueryClient()

export default function usePlayerQueueTracks() {
  const client = useContext(QueryClientContext) ?? standaloneClient
  const playlist = useAudioStore(state => state.playlist)
  const currentTrackId = useAudioStore(state => state.currentTrackId)
  const userId = useAuthStore(state => state.currentUser?.id)
  const tenantId = window.ENV?.TENANT_ID
  const { data: tracks = [], isLoading, isError, refetch } = useQuery({
    queryKey: ["player-queue", tenantId, userId, playlist],
    enabled: playlist.length > 0,
    queryFn: async ({ signal }) => {
      const params = new URLSearchParams()
      playlist.forEach(id => params.append("ids[]", id))
      const response = await get("/player/tracklist.json?" + params, { responseKind: "json", signal })
      if (!response.ok) throw new Error("Unable to load queue")
      return (await response.json).tracks
    },
    // Removing or reordering a track should not blank out the list while it refreshes.
    placeholderData: (previous, query) => {
      if (!previous || query.queryKey[1] !== tenantId || query.queryKey[2] !== userId) return
      const indexed = new Map(previous.map(track => [String(track.id), track]))
      if (playlist.every(id => indexed.has(id))) return playlist.map(id => indexed.get(id))
    },
    staleTime: 30_000,
    retry: 1,
  }, client)

  const currentIndex = tracks.findIndex(track => String(track.id) === currentTrackId)
  return {
    tracks,
    loading: isLoading,
    isError,
    refetch,
    currentIndex,
    nextTrack: currentIndex < 0 ? null : tracks[currentIndex + 1] ?? null,
  }
}
