import React, { useEffect, useRef, useState } from "react"
import { Link, useLocation } from "react-router-dom"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { get, post } from "@rails/request.js"
import { Check, ListMusic, Loader2, Maximize2, Minimize2, PanelRightClose, Pause, Play, Plus } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet"
import { useToast } from "@/hooks/use-toast"
import usePlayerQueueTracks from "@/hooks/usePlayerQueueTracks"
import { useSavedTrackIds } from "@/hooks/useSavedTracks"
import { cn } from "@/lib/utils"
import useAudioStore from "@/stores/audioStore"
import useArtistStore from "@/stores/artistStore"
import useAuthStore from "@/stores/authStore"
import I18n from "@/stores/locales"
import usePlayerQueueSheetStore from "@/stores/playerQueueSheetStore"
import useTrackVideoSidebarStore from "@/stores/trackVideoSidebarStore"
import { getUserDisplayName } from "@/utils/userDisplayName"
import Artwork from "../gallery/Artwork"
import { ShareButton } from "../gallery/RecordDetail"
import { SaveButton } from "../gallery/TrackGallery"
import * as styles from "../gallery/styles"

const t = (key, options) => I18n.t("track_video_sidebar." + key, options)
const icon = cn(styles.icon, "size-9")

function Media({ track, playing, expanded }) {
  const video = useRef(null)
  const [failed, setFailed] = useState(false)
  const audio = useAudioStore(state => state.audioElement)
  const toggle = useAudioStore(state => state.togglePlay)
  const hasVideo = track.has_video && track.video_url && !failed
  const artwork = track.artwork_urls?.large || track.cover_url?.large || track.artwork_url

  useEffect(() => {
    const element = video.current
    if (!element) return
    function sync() {
      if (audio && Number.isFinite(element.duration) && element.duration > 0) {
        element.currentTime = audio.currentTime % element.duration
      }
    }
    sync()
    element.addEventListener("loadedmetadata", sync)
    audio?.addEventListener("seeked", sync)
    if (playing) element.play().catch(() => {})
    else element.pause()
    return () => {
      element.removeEventListener("loadedmetadata", sync)
      audio?.removeEventListener("seeked", sync)
    }
  }, [audio, playing, hasVideo])

  const Icon = playing ? Pause : Play
  return (
    <button type="button" onClick={toggle} aria-label={I18n.t(playing ? "gallery.pause" : "gallery.play") + " · " + track.title}
      className={cn("group relative block w-full overflow-hidden rounded-[3px] focus-visible:outline-offset-[-3px]",
        expanded ? "h-full min-h-0" : "aspect-square", hasVideo && "bg-black")}>
      {hasVideo ? (
        <video ref={video} src={track.video_url} poster={artwork} loop muted playsInline preload="metadata"
          className={cn("absolute inset-0 size-full", expanded ? "object-contain" : "object-cover")}
          onError={() => setFailed(true)} />
      ) : (
        <Artwork eager item={{ ...track, artwork_url: artwork }} className={cn("size-full", expanded && "object-contain")} />
      )}
      <span className={cn("absolute bottom-3 left-3 grid size-11 place-items-center rounded-full bg-primary text-primary-foreground transition-opacity",
        playing && "opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100")}>
        <Icon className="size-5 fill-current" />
      </span>
    </button>
  )
}

function Artist({ track, onNavigate }) {
  const user = useAuthStore(state => state.currentUser)
  const client = useQueryClient()
  const { toast } = useToast()
  const username = track.user?.username || track.user_username
  const path = "/" + username
  const key = ["panel-artist", window.ENV.TENANT_ID, username, user?.id]
  const { data: artist } = useQuery({
    queryKey: key,
    enabled: Boolean(username),
    queryFn: async ({ signal }) => {
      const response = await get(path + ".json", { responseKind: "json", signal })
      if (!response.ok) throw new Error(t("error_title"))
      return (await response.json).user || null
    },
    staleTime: 30000,
    retry: false,
  })
  const { mutate: follow, isPending } = useMutation({
    mutationFn: async () => {
      const response = await post(path + "/follows.json", { responseKind: "json" })
      if (!response.ok) throw new Error(t("follow_error"))
      return response.json
    },
    onSuccess: data => {
      const updateArtist = previous => ({
        ...previous, is_following: data.is_following,
        stats: { ...previous?.stats, following_count: data.following_count },
      })
      client.setQueryData(key, updateArtist)
      const profile = useArtistStore.getState()
      if (profile.artist?.username === username) profile.setArtist(updateArtist(profile.artist))
      client.invalidateQueries({ queryKey: ["music-library", user.id] })
      client.invalidateQueries({ queryKey: ["personalized-home", user.id] })
    },
    onError: () => toast({ title: t("error_title"), description: t("follow_error"), variant: "destructive" }),
  })

  if (!username) return <p className={styles.artist}>{track.artist_name}</p>
  const following = artist?.is_following
  const name = getUserDisplayName(artist) || getUserDisplayName(track.user) || track.user_full_name || username
  const stats = artist?.stats
  const count = new Intl.NumberFormat(I18n.locale, { notation: "compact", maximumFractionDigits: 1 })
  return (
    <section className="min-w-0">
      <div className="flex flex-wrap items-center gap-3">
        <Link to={path} onClick={onNavigate} className="flex min-w-0 flex-1 items-center gap-2.5 hover:underline">
          <Artwork item={{ id: track.user_id, avatar_url: artist?.avatar_url || track.user_avatar_url }} small
            className="size-10 shrink-0 rounded-full" />
          <span className="min-w-0">
            <span className="block truncate font-semibold tracking-tight">{name}</span>
            <span className="block truncate text-sm text-muted-foreground">@{username}</span>
          </span>
        </Link>
        {user?.username !== username && <Button type="button" variant={following ? "secondary" : "default"} size="sm"
          disabled={isPending} aria-pressed={Boolean(following)} className="rounded-full shadow-none"
          onClick={() => user ? follow() : toast({ title: I18n.t("audio_player.auth_required_title"), description: t("auth_follow_required_description") })}>
          {isPending ? <Loader2 className="animate-spin" /> : following ? <Check /> : <Plus />}
          {t(following ? "following" : "follow")}
        </Button>}
      </div>
      {stats && <dl className="mt-4 flex flex-wrap gap-x-5 gap-y-2">
        {[[t("followers"), stats.following_count], [t("following_count"), stats.followers_count], [t("tracks_count"), stats.tracks_count]].map(([label, value]) =>
          value != null && <div className="flex flex-col-reverse" key={label}>
            <dt className="text-xs text-muted-foreground">{label}</dt>
            <dd className="font-semibold tracking-tight">{count.format(value)}</dd>
          </div>)}
      </dl>}
      {artist?.bio && <p className="mt-4 whitespace-pre-line text-sm leading-relaxed text-muted-foreground [overflow-wrap:anywhere]">{artist.bio}</p>}
    </section>
  )
}

function NextTrack({ onNavigate }) {
  const { loading, nextTrack, isError } = usePlayerQueueTracks()
  const openQueue = usePlayerQueueSheetStore(state => state.open)
  return (
    <section>
      <div className="mb-3 flex items-center justify-between gap-2">
        <h3 className="text-xl font-semibold tracking-[-.045em]">{t("next_in_queue")}</h3>
        <Button size="icon" variant="ghost" onClick={() => { onNavigate(); openQueue() }}
          title={t("open_queue")} aria-label={t("open_queue")} className={icon}><ListMusic /></Button>
      </div>
      {isError ? <p className="text-sm text-muted-foreground">{I18n.t("player_queue.error")}</p> :
        loading ? <p className="text-sm text-muted-foreground">{t("loading_queue")}</p> : nextTrack ? (
        <Link to={nextTrack.url || "/tracks/" + nextTrack.slug} onClick={onNavigate}
          className="flex min-w-0 items-center gap-3 hover:underline">
          <Artwork item={nextTrack} small className="size-12 shrink-0" />
          <span className="min-w-0">
            <span className={styles.title}>{nextTrack.title}</span>
            <span className={styles.artist}>{getUserDisplayName(nextTrack.user)}</span>
          </span>
        </Link>
      ) : <p className="text-sm text-muted-foreground">{t("empty_queue")}</p>}
    </section>
  )
}

export default function TrackVideoSidebar({ drawer = false }) {
  const track = useAudioStore(state => state.currentTrackMeta)
  const playing = useAudioStore(state => state.isPlaying && state.currentTrackId === String(state.currentTrackMeta?.id))
  const { close, isExpanded, toggleExpanded } = useTrackVideoSidebarStore()
  const saved = useSavedTrackIds()
  const { key } = useLocation()
  const previousPage = useRef(key)
  useEffect(() => {
    if (key !== previousPage.current && (isExpanded || drawer)) close()
    previousPage.current = key
  }, [key, isExpanded, drawer, close])
  if (!track) return null

  const expanded = !drawer && isExpanded
  const resizeLabel = t(expanded ? "collapse_panel" : "expand_panel")
  const url = track.url || "/tracks/" + track.slug
  function onNavigate() {
    if (expanded || drawer) close()
  }

  return (
    <div className="flex h-full min-w-0 flex-col bg-background text-foreground">
      <div className={cn("mb-3 flex items-center justify-between gap-1", drawer && "h-10 pr-10", expanded && "px-[4%]")}>
        <div className={cn(styles.eyebrow, "gap-x-2", playing ? "text-primary dark:text-ring" : "text-muted-foreground")}>
          <span className="size-2 rounded-full bg-current" />{t(playing ? "status_playing" : "status_queued")}
        </div>
        {!drawer && <div className="flex">
          <Button variant="ghost" size="icon" className={icon} onClick={toggleExpanded} aria-label={resizeLabel} title={resizeLabel}>
            {expanded ? <Minimize2 /> : <Maximize2 />}
          </Button>
          <Button variant="ghost" size="icon" className={icon} onClick={close} aria-label={t("hide_panel")} title={t("hide_panel")}>
            <PanelRightClose />
          </Button>
        </div>}
      </div>
      <div key={track.id} className={cn("min-h-0 flex-1 overflow-y-auto overscroll-contain",
        expanded && "grid grid-cols-[minmax(0,1fr)_32%] grid-rows-1 gap-[4%] px-[4%]")}>
        <Media track={track} playing={playing} expanded={expanded} />
        <div className={cn("min-w-0 space-y-6 pb-6", expanded ? "overflow-y-auto" : "mt-4")}>
          <section>
            <h2 className={cn(styles.detailTitle, "text-[1.75rem] leading-[1.04]!", expanded && "text-[clamp(2rem,3.5vw,4rem)]")}>
              <Link to={url} onClick={onNavigate} className="hover:underline">{track.title}</Link>
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">{track.artist_name || track.user_full_name}</p>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-1">
              <div className={cn(styles.eyebrow, "min-w-0 flex-1 gap-1 text-muted-foreground")}>
                <span className="truncate">{track.album_title || t("single_fallback")}</span>
                <span aria-hidden="true">·</span>
                <span>{t(track.has_video ? "format_video_audio" : "format_audio_only")}</span>
              </div>
              <div className="flex items-center">
                <SaveButton track={track} saved={saved} showCount className="h-9 px-2" />
                <ShareButton url={url} title={track.title} className={icon}
                  description={t("share_description", { title: track.title, artist: track.artist_name })} />
              </div>
            </div>
            {track.description && <p className="mt-3 whitespace-pre-line text-sm text-muted-foreground [overflow-wrap:anywhere]">{track.description}</p>}
          </section>
          <Artist track={track} onNavigate={onNavigate} />
          <NextTrack onNavigate={onNavigate} />
        </div>
      </div>
    </div>
  )
}

export function TrackVideoDrawer() {
  const hasTrack = useAudioStore(state => Boolean(state.currentTrackMeta?.id))
  const { isOpen, close } = useTrackVideoSidebarStore()
  return (
    <Sheet open={isOpen && hasTrack} onOpenChange={open => { if (!open) close() }}>
      <SheetContent side="right" aria-describedby={undefined}
        className="h-dvh w-full border-0 px-5 py-4 shadow-none sm:max-w-md [&>button]:right-5 [&>button]:rounded-full [&>button]:p-3">
        <SheetTitle className="sr-only">{t("track_details")}</SheetTitle>
        <TrackVideoSidebar drawer />
      </SheetContent>
    </Sheet>
  )
}
