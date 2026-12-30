import React, { useState } from "react"
import { Link } from "react-router-dom"
import { Lock, Pause, Play } from "lucide-react"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import useAudioStore from "@/stores/audioStore"
import I18n from "@/stores/locales"
import { useInfiniteScroll } from "@/hooks/useInfiniteScroll"
import { getUserDisplayName } from "@/utils/userDisplayName"
import { playlistTypeLabel } from "../playlists/PlaylistShowcaseCard"
import PlaylistPreviewBadge from "../playlists/PlaylistPreviewBadge"
import Artwork from "./Artwork"
import { GalleryHeading, GalleryError, playable, t, useGalleryView } from "./TrackGallery"
import * as styles from "./styles"

const types = {
  playlists: ["playlist", "album", "ep", "demo"],
  albums: ["album", "ep"],
  discography: ["playlist", "album", "ep", "single", "compilation"],
}

function collectionUrl(scope, username, type) {
  if (scope === "discography") {
    return type === "all" ? `/${username}/all_playlists.json` : `/${username}/playlists_filter.json?kind=${type}`
  }
  if (username) return `/${username}/${scope}.json`
  if (scope === "albums" && type === "all") return "/playlists.json?type=albums"
  return "/playlists.json?type=" + type
}

export function Record({ item, list, eager, actions }) {
  const tracks = item.tracks || []
  const queue = tracks.filter(playable)
  const current = useAudioStore(state => queue.find(track => String(track.id) === state.currentTrackId))
  const playing = useAudioStore(state => Boolean(current && state.isPlaying))
  const Icon = playing ? Pause : Play
  const url = item.url || "/playlists/" + item.slug
  const label = playlistTypeLabel(item.playlist_type)
  const year = (item.release_date || item.created_at)?.slice(0, 4)

  function toggle() {
    const player = useAudioStore.getState()
    if (playing) return player.pause()
    player.setPlaylist(queue)
    player.play((current || queue[0]).id)
  }

  return (
    <article className={cn("min-w-0", list && "flex items-center gap-4 border-t py-3 last:border-b md:gap-6")}>
      <div className={cn("group relative", list ? "size-14 shrink-0" : "mb-3")}>
        <Link to={url} aria-label={item.title}><Artwork item={item} eager={eager} small={list} /></Link>
        {queue.length > 0 && (
          <Button type="button" size="icon" onClick={toggle} aria-label={t(playing ? "pause" : "play") + " · " + item.title}
            className={cn(styles.icon, "absolute shadow-none transition-opacity group-hover:opacity-100 group-focus-within:opacity-100",
              list ? "inset-0 size-full rounded-[3px]" : "bottom-[7%] left-[7%] lg:size-11",
              !playing && "bg-black/80 text-white hover:bg-black pointer-fine:opacity-0")}>
            <Icon fill="currentColor" />
          </Button>
        )}
        {!list && <PlaylistPreviewBadge playlist={item} className="pointer-events-none absolute top-2 left-2 bg-background dark:text-ring" />}
        {!list && actions && <div className="absolute right-[7%] bottom-[7%] rounded-full bg-background transition-opacity group-hover:opacity-100 group-focus-within:opacity-100 pointer-fine:opacity-0">{actions}</div>}
      </div>
      <div className="min-w-0 flex-1">
        <Link className={cn(styles.title, playing && "text-primary dark:text-ring")} to={url} title={item.title}>
          {item.private && <Lock className="mr-1 inline size-3" aria-label={I18n.t("tracks.private_label")} />}
          {item.title}
        </Link>
        <Link className={cn(styles.artist, "hover:underline")} to={"/" + item.user.username}>{getUserDisplayName(item.user)}</Link>
      </div>
      {list && <PlaylistPreviewBadge playlist={item} className="hidden dark:text-ring sm:flex" />}
      <div className={cn(styles.eyebrow, "text-muted-foreground", list ? "max-sm:flex-col max-sm:items-end" : "mt-2 gap-x-2")}>
        <span>{label}</span>
        {year && <span>{year}</span>}
        <span>{I18n.t("users.artist_page.discography.track_count", { count: item.tracks_count ?? tracks.length })}</span>
      </div>
      {list && actions}
    </article>
  )
}

export default function RecordCollection({ scope = "playlists", username, hideEmpty = false }) {
  const [type, setType] = useState("all")
  const [view, chooseView] = useGalleryView("rv-records")
  const { items, data, loading, hasMore, lastElementRef, refresh } = useInfiniteScroll(collectionUrl(scope, username, type))
  const title = scope === "discography" ? I18n.t("users.artist_page.discography.badge")
    : scope === "albums" ? I18n.t("profile.albums") : I18n.t("playlists.title")
  const filters = !username || scope === "discography"
  if (!data && !loading) return <GalleryError retry={refresh} />
  if (!loading && !items.length && type === "all" && hideEmpty) return null

  return (
    <section className={cn(styles.frame, "py-8 md:py-10", username && "border-b")} aria-label={title} aria-busy={loading}>
      <GalleryHeading title={title} count={data?.metadata?.total_count} heading={username ? "h2" : "h1"}
        view={view} chooseView={chooseView} />
      {filters && (
        <ToggleGroup type="single" value={type} onValueChange={value => value && setType(value)}
          aria-label={t("record_type")} className="mb-7 flex-wrap justify-start gap-1">
          {["all", ...types[scope]].map(value => (
            <ToggleGroupItem key={value} value={value}
              className={cn("rounded-full px-4 text-muted-foreground data-[state=on]:bg-primary data-[state=on]:text-primary-foreground",
                scope === "playlists" && "max-sm:px-2")}>
              {value === "all" ? I18n.t("profile.all") : playlistTypeLabel(value)}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      )}
      <div className={view === "grid" ? styles.grid : undefined}>
        {!data && loading && [0, 1, 2, 3].map(i => (
          <Skeleton key={i} className={view === "grid" ? "aspect-square" : "mb-3 h-16"} />
        ))}
        {items.map((item, index) => <Record key={item.id} item={item} list={view === "list"} eager={index < 4} />)}
      </div>
      {hasMore && items.length > 0 && <div className="h-px" ref={lastElementRef} />}
      {loading && <div className={styles.notice} role="status">{t("loading")}</div>}
      {!loading && !items.length && <p className={styles.notice}>{I18n.t("playlists.no_playlists")}</p>}
    </section>
  )
}
