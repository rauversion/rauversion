import useAudioStore from "@/stores/audioStore"

export default function useMediaPlayback(trackIds, { single = false, queue } = {}) {
  const active = useAudioStore(state => {
    if (single) return trackIds[0] === state.currentTrackId
    // A track can belong to several albums, playlists and the listener's likes.
    return trackIds.includes(state.currentTrackId) && state.playlist.length === trackIds.length &&
      trackIds.every((id, i) => id === state.playlist[i])
  })
  const playing = useAudioStore(state => active && state.isPlaying)

  function toggle() {
    const player = useAudioStore.getState()
    if (playing) return player.pause()
    player.setPlaylist(queue || trackIds)
    player.play(active ? player.currentTrackId : trackIds[0])
  }

  return { active, playing, toggle }
}
