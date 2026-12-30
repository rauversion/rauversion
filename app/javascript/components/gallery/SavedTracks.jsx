import React from "react"
import { Link } from "react-router-dom"
import { Play, Shuffle } from "lucide-react"
import useSavedTracks from "@/hooks/useSavedTracks"
import useAudioStore from "@/stores/audioStore"
import { Button } from "@/components/ui/button"
import * as styles from "./styles"
import TrackGallery, { GalleryError, GalleryLoading, t } from "./TrackGallery"

export default function SavedTracks() {
  const { data, isPending, isError, hasNextPage, fetchNextPage, isFetchingNextPage, refetch } = useSavedTracks()
  if (isPending) return <GalleryLoading />
  if (!data) return <GalleryError retry={() => refetch()} />

  const ids = data.pages[0].liked_playlist.track_ids
  const tracks = data.pages.flatMap(page => page.collection)

  function playAll(shuffle) {
    const queue = [...ids]
    if (shuffle) {
      for (let i = queue.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1))
        ;[queue[i], queue[j]] = [queue[j], queue[i]]
      }
    }
    const player = useAudioStore.getState()
    player.setPlaylist(queue)
    player.play(queue[0])
  }

  return (
    <TrackGallery tracks={tracks} title={t("saved")} count={ids.length} queue={ids}
      empty={<div className={styles.notice}>{t("no_saved")} <Link to="/" className="font-semibold text-foreground hover:underline">{t("explore")}</Link></div>}
      actions={isError ? <GalleryError retry={() => refetch()} /> : hasNextPage &&
        <Button variant="ghost" onClick={() => fetchNextPage()} disabled={isFetchingNextPage}>
          {t(isFetchingNextPage ? "loading" : "more")}
        </Button>}>
      {ids.length > 0 && (
        <div className={styles.options}>
          <Button className="rounded-full shadow-none" onClick={() => playAll(false)}><Play size={15} fill="currentColor" />{t("play_all")}</Button>
          <Button variant="ghost" onClick={() => playAll(true)}><Shuffle size={16} />{t("shuffle")}</Button>
        </div>
      )}
    </TrackGallery>
  )
}
