import React, { useState } from "react"
import { Link, useNavigate } from "react-router-dom"
import { Grid2x2, Heart, List, Lock, Pause, Play } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { cn } from "@/lib/utils"
import I18n from "@/stores/locales"
import useAudioStore from "@/stores/audioStore"
import useAuthStore from "@/stores/authStore"
import { useSavedTrackIds } from "@/hooks/useSavedTracks"
import useTrackLikeAction from "@/hooks/useTrackLikeAction"
import { getUserDisplayName } from "@/utils/userDisplayName"
import TrackPreviewBadge from "../tracks/TrackPreviewBadge"
import Artwork from "./Artwork"
import * as styles from "./styles"

export const t = (key, options) => I18n.t("gallery." + key, options)
export const playable = track => Boolean(track.playable || track.audio_url || track.mp3_audio_url)

export function SaveButton({ track, saved, className, showCount = false }) {
  const user = useAuthStore(state => state.currentUser)
  const { toggleLike, isPending } = useTrackLikeAction()
  const navigate = useNavigate()
  const liked = saved?.has(track.id) ?? Boolean(track.like_id)
  const count = Math.max(0, (track.likes_count || 0) + Number(liked) - Number(Boolean(track.like_id)))
  const label = I18n.t(liked ? "audio_player.unlike" : "audio_player.like")

  function save() {
    if (!user) return navigate("/library/likes")
    toggleLike({
      track,
      onPatch: patch => {
        const { currentTrackMeta, setCurrentTrackMeta } = useAudioStore.getState()
        if (currentTrackMeta?.id === track.id) setCurrentTrackMeta({ ...currentTrackMeta, ...patch })
      },
    })
  }

  return (
    <Button type="button" variant="ghost" size="icon" aria-label={label + " · " + track.title}
      className={cn(styles.icon, showCount && "w-auto gap-2 px-3", liked && "text-primary dark:text-ring", className)}
      aria-pressed={liked} title={label} disabled={isPending}
      onClick={save}>
      <Heart fill={liked ? "currentColor" : "none"} />{showCount && count}
    </Button>
  )
}

export function GalleryLoading() {
  return (
    <div className={cn(styles.frame, "py-10")} role="status" aria-label={t("loading")}>
      <Skeleton className="mb-8 h-12 w-1/2 md:h-16" />
      <div className={styles.grid}>{[0, 1, 2, 3].map(i => <Skeleton className="aspect-square" key={i} />)}</div>
    </div>
  )
}

export function GalleryError({ retry, message = t("failed") }) {
  return (
    <div className={styles.notice} role="alert">
      {message} <Button variant="link" onClick={retry}>{t("retry")}</Button>
    </div>
  )
}

function GalleryTrack({ track, index, list, canPlay, onPlay, saved, renderActions }) {
  const active = useAudioStore(state => state.currentTrackId === String(track.id))
  const playing = useAudioStore(state => state.currentTrackId === String(track.id) && state.isPlaying)
  const artists = track.artists?.length ? track.artists : [track.user]
  const Icon = playing ? Pause : Play
  const url = "/tracks/" + track.slug
  const artClass = cn("group relative block overflow-hidden rounded-[3px]", list ? "size-12 shrink-0" : "col-span-2 aspect-square w-full")
  const selected = active && list

  return (
    <article className={cn("relative min-w-0",
      list ? "flex items-center gap-3 border-t px-2 py-3 last:border-b sm:gap-6 sm:px-4" :
        "grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-1 gap-y-2.5 lg:gap-y-3.5",
      selected && "border-primary bg-primary text-primary-foreground")}>
      {list && <span className={cn(styles.mono, "hidden sm:inline")}>{String(index + 1).padStart(2, "0")}</span>}
      {canPlay ? (
        <Button type="button" variant="ghost" className={cn(artClass, "h-auto p-0 hover:bg-transparent")} onClick={onPlay}
          aria-label={t(playing ? "pause" : "play") + " · " + track.title}>
          <Artwork item={track} eager={index < 4} small={list} />
          <span className={cn(
            "absolute grid place-items-center rounded-full bg-black/80 text-white transition-opacity group-focus-visible:opacity-100 group-hover:opacity-100",
            list ? "inset-0 rounded-none bg-black/50" : "bottom-[7%] left-[7%] size-9 lg:size-11",
            active && !list && "bg-primary text-primary-foreground", !active && "pointer-fine:opacity-0")}>
            <Icon fill="currentColor" />
          </span>
        </Button>
      ) : (
        <Link to={url} className={artClass} aria-label={track.title}><Artwork item={track} small={list} /></Link>
      )}
      <div className="min-w-0 flex-1">
        <Link className={styles.title} title={track.title} to={url}>
          {track.private && <Lock className="mr-1 inline size-3" aria-label={I18n.t("tracks.private_label")} />}
          {track.title}
        </Link>
        <div className={cn(styles.artist, "[&_a:hover]:underline", selected && "text-primary-foreground/90")}>
          {artists.map((artist, i) => (
            <React.Fragment key={artist.id}>
              {i > 0 && ", "}
              <Link to={"/" + artist.username}>{getUserDisplayName(artist)}</Link>
            </React.Fragment>
          ))}
        </div>
      </div>
      <TrackPreviewBadge track={track} compact className={cn(!list && "pointer-events-none absolute left-2 top-2 bg-background", "dark:text-ring", selected && "text-primary-foreground dark:text-primary-foreground")} />
      {list && <>
        <span className={cn(styles.mono, "hidden w-1/5 truncate uppercase sm:block")}>{track.album_title || track.genre}</span>
        <span className={styles.mono}>{track.duration ? useAudioStore.getState().formatTime(track.duration) : "–:––"}</span>
      </>}
      <div className={cn("-mr-2 flex items-center", renderActions && !list && "max-sm:[&_button]:size-7")}>
        <SaveButton track={track} saved={saved} className={selected && "text-primary-foreground dark:text-primary-foreground"} />
        {renderActions?.(track)}
      </div>
    </article>
  )
}

export function useGalleryView(key = "rv-view", initial = "grid") {
  const [view, setView] = useState(() => localStorage.getItem(key) || initial)
  function chooseView(next) {
    if (!next) return
    setView(next)
    localStorage.setItem(key, next)
  }

  return [view, chooseView]
}

export function GalleryViewToggle({ view, chooseView }) {
  return (
    <ToggleGroup type="single" value={view} onValueChange={chooseView} aria-label={I18n.t("music_library_layout.view_as")} className="-mr-2 gap-0">
      {[["grid", Grid2x2], ["list", List]].map(([key, Icon]) => (
        <ToggleGroupItem key={key} value={key} aria-label={t(key)}
          className="size-9 text-muted-foreground data-[state=on]:bg-transparent data-[state=on]:text-primary sm:size-11 dark:data-[state=on]:text-ring [&_svg]:size-5">
          <Icon />
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  )
}

export function GalleryHeading({ title, count, heading: Heading = "h1", view, chooseView, children }) {
  return (
    <header className={cn("mb-6 flex items-end justify-between gap-2", Heading === "h1" && "sm:mb-9 lg:[@media(max-height:760px)]:mb-6")}>
      <Heading className={cn("min-w-0 font-bold tracking-[-0.055em]",
        Heading === "h1" ? "text-[clamp(1.6rem,8vw,5.75rem)] sm:text-[clamp(2.5rem,6.6vw,5.75rem)] leading-none" : styles.sectionTitle)}>
        {title}{count != null && <sup className="ml-2 align-top text-[clamp(.75rem,1.65vw,1.375rem)] leading-normal font-semibold tracking-tight text-primary dark:text-ring top-0">
          ({String(count).padStart(2, "0")})
        </sup>}
      </Heading>
      {chooseView && <GalleryViewToggle view={view} chooseView={chooseView} />}
      {children}
    </header>
  )
}

export function TrackItems({ tracks, view, queue, onQueue, renderActions }) {
  const ids = queue || tracks.filter(playable).map(track => track.id)
  const playableIds = new Set(ids)
  const saved = useSavedTrackIds()

  function play(track) {
    const player = useAudioStore.getState()
    if (player.currentTrackId === String(track.id) && player.isPlaying) return player.pause()
    onQueue?.()
    player.setPlaylist(ids)
    player.play(track.id)
  }

  return (
    <div className={cn(view === "grid" && styles.grid)}>
      {tracks.map((track, index) => (
        <GalleryTrack key={track.id + "-" + index} renderActions={renderActions} track={track} index={index} list={view === "list"}
          saved={saved} canPlay={playableIds.has(track.id)} onPlay={() => play(track)} />
      ))}
    </div>
  )
}

export default function TrackGallery({
  tracks, title, count = tracks.length, queue, onQueue, children, actions, empty,
  heading = "h1", ordered = false, renderActions,
}) {
  const [view, chooseView] = useGalleryView(ordered ? "rv-tracklist" : "rv-view", ordered ? "list" : "grid")

  return (
    <section className={cn(styles.frame, "py-7 sm:py-10 lg:py-14 lg:[@media(max-height:760px)]:py-7")} aria-label={title}>
      <GalleryHeading {...{ title, count, heading, view, chooseView }} />
      {children}
      {tracks.length ? (
        <TrackItems {...{ tracks, view, queue, onQueue, renderActions }} />
      ) : empty || <div className={styles.notice}>{t("empty")}</div>}
      {actions && <div className="mt-5 flex items-center justify-between gap-2 sm:mt-8 lg:[@media(max-height:760px)]:mt-4">{actions}</div>}
    </section>
  )
}
