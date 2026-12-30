import React, { useState } from "react"
import { ListMusic, Pause, Play, Trash2, Undo2, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import usePlayerQueueTracks from "@/hooks/usePlayerQueueTracks"
import { cn } from "@/lib/utils"
import useAudioStore from "@/stores/audioStore"
import I18n from "@/stores/locales"
import { getUserDisplayName } from "@/utils/userDisplayName"
import Artwork from "./gallery/Artwork"
import Timeline from "./gallery/Timeline"
import * as styles from "./gallery/styles"

const t = key => I18n.t("player_queue." + key)
const number = index => String(index).padStart(2, "0")

function artistName(track) {
  return track.artist_name || track.artists?.map(getUserDisplayName).filter(Boolean).join(", ") ||
    getUserDisplayName(track.user) || track.user_username
}

function RemoveTrack({ track }) {
  const remove = useAudioStore(state => state.removeFromPlaylist)
  return (
    <Button type="button" size="icon" variant="ghost" onClick={() => remove(track.id)}
      aria-label={t("remove_track") + " · " + track.title} title={t("remove_track")}
      className="-mr-2 shrink-0 rounded-full text-muted-foreground hover:bg-muted hover:text-destructive">
      <X />
    </Button>
  )
}

// Only the timeline subscribes to the player's progress events.
function QueueTimeline({ track }) {
  const position = useAudioStore(state => state.currentTime)
  const duration = useAudioStore(state => state.duration)
  const ready = useAudioStore(state => state.currentTrackMeta?.id === track.id && Boolean(state.currentTrackMeta.audio_url))
  const formatTime = useAudioStore(state => state.formatTime)
  function seek(position) {
    document.dispatchEvent(new CustomEvent("audio-process-mouseup-" + track.id, { detail: { position } }))
  }

  return (
    <Timeline track={track} position={position} duration={duration || track.duration || 0}
      formatTime={formatTime} onSeek={ready ? seek : undefined} />
  )
}

function CurrentTrack({ track }) {
  const playing = useAudioStore(state => state.isPlaying)
  const toggle = useAudioStore(state => state.togglePlay)
  const meta = useAudioStore(state => state.currentTrackMeta)
  const current = meta && String(meta.id) === String(track.id) ? meta : track
  const Icon = playing ? Pause : Play

  return (
    <section className="space-y-3" aria-current="true">
      <div className="flex items-center gap-3 @sm:gap-5">
        <Button type="button" variant="ghost" onClick={toggle}
          aria-label={I18n.t(playing ? "gallery.pause" : "gallery.play") + " · " + track.title}
          className="relative size-20 shrink-0 overflow-hidden rounded-[3px] p-0 @sm:size-24 @md:size-28">
          <Artwork eager item={track} className="size-full" />
          <span className="absolute bottom-1.5 left-1.5 grid size-9 place-items-center rounded-full bg-primary text-primary-foreground @sm:bottom-2 @sm:left-2 @sm:size-10">
            <Icon className="fill-current" />
          </span>
        </Button>
        <div className="min-w-0 flex-1" aria-live="polite">
          <div className={cn(styles.eyebrow, "mb-1.5 gap-x-2", playing ? "text-primary dark:text-ring" : "text-muted-foreground")}>
            <span className="size-2 rounded-full bg-current" />
            {playing ? I18n.t("track_video_sidebar.status_playing") : t("paused")}
          </div>
          <h3 title={track.title} className="line-clamp-3 text-xl font-bold leading-[1.05] tracking-[-.045em] [overflow-wrap:anywhere] @sm:text-2xl @md:text-[1.75rem]">
            {track.title}
          </h3>
          <p className={cn(styles.artist, "mt-1")}>{artistName(current)}</p>
        </div>
        <RemoveTrack track={track} />
      </div>
      <QueueTimeline track={current} />
    </section>
  )
}

function QueueGroup({ title, tracks, start }) {
  const play = useAudioStore(state => state.play)
  const formatTime = useAudioStore(state => state.formatTime)
  if (!tracks.length) return null

  return (
    <section>
      <h3 className="mb-4 text-xl font-semibold leading-tight tracking-[-.045em] @sm:text-2xl">{title}</h3>
      <ol className="space-y-4" start={start}>
        {tracks.map((track, index) => (
          <li key={track.id} className="flex min-w-0 items-center gap-2 @sm:gap-3">
            <Button type="button" variant="ghost" onClick={() => play(track.id)}
              aria-label={I18n.t("gallery.play") + " · " + track.title + " · " + artistName(track)}
              className="group h-auto min-w-0 flex-1 justify-start gap-2.5 rounded-[3px] p-0 text-left hover:bg-transparent hover:text-primary @sm:gap-4 dark:hover:text-ring">
              <span className={cn(styles.mono, "hidden shrink-0 text-muted-foreground @sm:block")}>{number(start + index)}</span>
              <span className="relative size-11 shrink-0 overflow-hidden rounded-[3px] @sm:size-[52px]">
                <Artwork item={track} small />
                <span className="absolute inset-0 grid place-items-center bg-black/50 text-white opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
                  <Play className="fill-current" />
                </span>
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-base font-semibold leading-tight tracking-[-.035em]" title={track.title}>{track.title}</span>
                <span className="mt-0.5 block truncate text-sm font-normal text-muted-foreground">{artistName(track)}</span>
              </span>
              <span className={cn(styles.mono, "shrink-0 text-muted-foreground")}>{track.duration ? formatTime(track.duration) : "–:––"}</span>
            </Button>
            <RemoveTrack track={track} />
          </li>
        ))}
      </ol>
    </section>
  )
}

export default function PlayerSidebar() {
  const { tracks, currentIndex, loading, isError, refetch } = usePlayerQueueTracks()
  const playlist = useAudioStore(state => state.playlist)
  const [cleared, setCleared] = useState(null)
  const current = tracks[currentIndex]
  const count = loading || isError ? playlist.length : tracks.length

  function clear() {
    setCleared(playlist)
    useAudioStore.getState().clearPlaylist()
  }

  function undoClear() {
    useAudioStore.getState().setPlaylist(cleared)
    setCleared(null)
  }

  return (
    <div className="@container flex h-full min-h-0 flex-col bg-background text-foreground">
      <div className="flex items-center gap-3 pb-6 pl-5 pr-16 pt-6 sm:pl-7 sm:pr-20 sm:pt-8">
        <h2 className="mr-auto text-3xl font-bold leading-none tracking-[-.05em] @sm:text-4xl @md:text-5xl">
          {t("heading")}
          <sup className="top-0 ml-1.5 align-top text-sm font-semibold tracking-normal text-primary dark:text-ring">
            ({number(count)})
          </sup>
        </h2>
        {playlist.length > 0 && (
          <Button type="button" variant="secondary" size="sm" className="rounded-full px-3 shadow-none hover:text-destructive"
            onClick={clear} aria-label={t("clear_all")}>
            <Trash2 />{t("clear")}
          </Button>
        )}
      </div>
      <div className="min-h-0 flex-1 space-y-7 overflow-y-auto overscroll-contain px-5 pb-[max(2rem,env(safe-area-inset-bottom))] pt-1 sm:px-7">
        {loading ? (
          <div role="status" aria-label={t("loading")} className="space-y-4">
            {[0, 1, 2].map(i => (
              <div key={i} className="flex items-center gap-4">
                <Skeleton className={cn("size-12 rounded-[3px] bg-muted", !i && "size-24")} />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-4 w-2/3 bg-muted" /><Skeleton className="h-3 w-1/3 bg-muted" />
                </div>
              </div>
            ))}
          </div>
        ) : isError ? (
          <div role="alert" className={styles.notice}>
            {t("error")}
            <Button variant="ghost" className="rounded-full text-primary dark:text-ring" onClick={() => refetch()}>
              {I18n.t("gallery.retry")}
            </Button>
          </div>
        ) : !tracks.length ? (
          <div className="flex flex-col items-center gap-4 py-16 text-center">
            <ListMusic className="size-10 text-primary dark:text-ring" />
            <p role="status" className="text-xl font-semibold tracking-[-.04em]">{t("empty")}</p>
            {cleared && !playlist.length && (
              <Button className={styles.pill} onClick={undoClear}>
                <Undo2 />{t("undo")}
              </Button>
            )}
          </div>
        ) : (
          <>
            {current && <CurrentTrack track={current} />}
            <QueueGroup title={current ? I18n.t("track_video_sidebar.next_in_queue") : t("queued")}
              tracks={tracks.slice(currentIndex + 1)} start={currentIndex + 2} />
            {current && currentIndex === tracks.length - 1 && <p className="text-sm text-muted-foreground">{I18n.t("track_video_sidebar.empty_queue")}</p>}
            {currentIndex > 0 && <QueueGroup title={t("previous")} tracks={tracks.slice(0, currentIndex)} start={1} />}
          </>
        )}
      </div>
    </div>
  )
}
