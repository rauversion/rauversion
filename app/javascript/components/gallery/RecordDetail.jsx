import React, { useEffect, useState } from "react"
import { Link } from "react-router-dom"
import { ArrowUpRight, Heart, ListPlus, Lock, Pause, Play, Plus, Repeat, Settings, Share2, SlidersHorizontal } from "lucide-react"
import { post } from "@rails/request.js"
import { useToast } from "@/hooks/use-toast"
import { Button } from "@/components/ui/button"
import { ShareDialog } from "@/components/ui/share-dialog"
import { Comments } from "@/components/comments/Comments"
import { cn } from "@/lib/utils"
import { getUserDisplayName } from "@/utils/userDisplayName"
import I18n from "@/stores/locales"
import useAudioStore from "@/stores/audioStore"
import { useSavedTrackIds } from "@/hooks/useSavedTracks"
import MusicPurchase from "../shared/MusicPurchase"
import TrackPreviewBadge from "../tracks/TrackPreviewBadge"
import PlaylistPreviewBadge from "../playlists/PlaylistPreviewBadge"
import AddToPlaylist from "../playlists/AddToPlaylist"
import { playlistTypeLabel } from "../playlists/PlaylistShowcaseCard"
import Timeline from "./Timeline"
import TrackGallery, { SaveButton, t } from "./TrackGallery"
import Artwork from "./Artwork"
import Shelf from "./Shelf"
import useGalleryMetadata from "./useGalleryMetadata"
import * as styles from "./styles"

const copy = key => I18n.t("tracks.show." + key)

function RecordTitle({ item, children }) {
  const { title, user, label, artists = [] } = item
  const credits = [user, ...artists, label].filter((artist, i, all) =>
    artist && all.findIndex(other => other?.id === artist.id) === i)
  return (
    <div>
      <h1 className={cn(
        title.length < 12 ? "text-[clamp(3rem,8vw,8rem)]" :
          title.length < 28 ? "text-[clamp(2.6rem,6vw,6rem)]" : "text-[clamp(2rem,4.4vw,4.75rem)]",
        styles.detailTitle)}>
        {title}
      </h1>
      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-lg font-medium tracking-tight md:text-2xl">
        {credits.map(artist => (
          <Link key={artist.id} to={"/" + artist.username} className="inline-flex min-w-0 items-center gap-2 hover:underline">
            <span className="size-7 shrink-0 overflow-hidden rounded-full"><Artwork item={artist} small /></span>
            <span className="truncate">{getUserDisplayName(artist)}</span>
          </Link>
        ))}
        {children}
      </div>
    </div>
  )
}

function Metadata({ item, children }) {
  const date = item.release_date || item.created_at
  return (
    <div className={styles.eyebrow}>
      <span className="size-2 rounded-full bg-current" />
      {children}
      {date && <time dateTime={date}>{new Date(date).toLocaleDateString(I18n.locale, {
        day: "numeric", month: "short", year: "numeric", timeZone: "UTC",
      })}</time>}
      {item.private && <span className="inline-flex items-center gap-1"><Lock size={12} />{I18n.t("tracks.private_label")}</span>}
    </div>
  )
}

function PlayButton({ playing, onClick, inverted, disabled }) {
  const Icon = playing ? Pause : Play
  return (
    <Button className={cn(styles.pill, "mr-1", inverted && "bg-primary-foreground text-primary hover:bg-primary-foreground/90")}
      onClick={onClick} disabled={disabled}>
      <Icon fill="currentColor" /> {t(playing ? "pause" : "listen")}
    </Button>
  )
}

export function ShareButton({ url, title, description, className }) {
  return (
    <ShareDialog url={window.location.origin + url} title={title} description={description || title}>
      <Button variant="ghost" size="icon" className={cn(styles.icon, className)} aria-label={copy("share")} title={copy("share")}>
        <Share2 />
      </Button>
    </ShareDialog>
  )
}

function RepostButton({ track }) {
  const [reposted, setReposted] = useState(track.reposted_by_current_user)
  const [pending, setPending] = useState(false)
  const { toast } = useToast()

  async function toggle() {
    setPending(true)
    try {
      const response = await post("/tracks/" + track.slug + "/reposts", { responseKind: "json" })
      if (!response.ok) throw new Error()
      setReposted((await response.json).reposted)
    } catch {
      toast({ title: t("repost_error"), variant: "destructive" })
    } finally {
      setPending(false)
    }
  }

  return (
    <Button variant="ghost" size="icon" className={cn(styles.icon, reposted && "text-primary dark:text-ring")}
      aria-label={copy("repost")} title={copy("repost")} aria-pressed={reposted} disabled={pending} onClick={toggle}>
      <Repeat />
    </Button>
  )
}

function RecordComments({ type, slug }) {
  return (
    <section className={cn(styles.frame, "grid gap-6 border-t py-10 md:grid-cols-[32%_1fr]")}>
      <h2 className={styles.sectionTitle}>{copy("comments")}</h2>
      <Comments key={slug} resourceType={type} resourceId={slug} />
    </section>
  )
}

function TrackWave({ track, playing, onPlay }) {
  const [pending, setPending] = useState(null)
  const active = useAudioStore(state => state.currentTrackId === String(track.id))
  const position = useAudioStore(state => active ? state.currentTime : 0)
  const loadedDuration = useAudioStore(state => active && state.currentTrackMeta?.id === track.id && state.duration)
  const formatTime = useAudioStore(state => state.formatTime)

  // A new source can't be scrubbed until the shared player has its metadata.
  useEffect(() => {
    if (pending === null) return
    if (!active) return setPending(null)
    if (!loadedDuration) return
    document.dispatchEvent(new CustomEvent("audio-process-mouseup-" + track.id, {
      detail: { position: Math.min(pending, loadedDuration) },
    }))
    setPending(null)
  }, [pending, active, loadedDuration, track.id])

  function seek(next) {
    setPending(next)
    if (!loadedDuration && !playing) onPlay()
  }

  return (
    <Timeline expanded track={{ peaks: track.player_peaks }} duration={loadedDuration || track.duration || 0} position={pending ?? position}
      onSeek={track.processed && track.playback_url ? seek : undefined} formatTime={formatTime} />
  )
}

export function TrackDetail({ track, playing, onPlay, onEdit, mastering, processing, playlists, signedIn }) {
  useGalleryMetadata(track, "track")
  const saved = useSavedTrackIds()
  const [adding, setAdding] = useState(false)
  return (
    <main>
      <section className={cn(styles.frame, "grid items-center gap-6 py-7 md:grid-cols-[1fr_37%] md:gap-[6%] md:py-12")}>
        <div className="flex min-w-0 flex-col justify-between gap-6 self-stretch">
          <div className="text-primary dark:text-ring">
            <Metadata item={track}>
              <span>{track.dj_set ? "DJ set" : track.podcast ? "Podcast" : t("track")}</span>
              {track.genre && <Link className="hover:underline" to={"/tracks?genre=" + encodeURIComponent(track.genre)}>{track.genre}</Link>}
            </Metadata>
          </div>
          <RecordTitle item={track}><TrackPreviewBadge track={track} className="dark:text-ring" /></RecordTitle>
          {processing || <TrackWave track={track} playing={playing} onPlay={onPlay} />}
          <div className="flex flex-wrap items-center gap-1">
            <PlayButton playing={playing} onClick={onPlay} disabled={!track.processed || !track.playback_url} />
            <SaveButton track={track} saved={saved} showCount />
            {signedIn && !track.private && <RepostButton track={track} />}
            <ShareButton url={"/tracks/" + track.slug} title={track.title}
              description={I18n.t("tracks.show.share_description", { title: track.title, artist: getUserDisplayName(track.user) })} />
            {signedIn && <Button variant="ghost" size="icon" className={styles.icon} aria-label={I18n.t("playlists.add_to_playlists")} onClick={() => setAdding(true)}><ListPlus /></Button>}
            {mastering && <Button asChild variant="ghost" size="icon" className={styles.icon}>
              <Link to={"/tracks/" + track.slug + "/masterings"} aria-label="Masterings"><SlidersHorizontal /></Link>
            </Button>}
            {onEdit && <Button variant="ghost" size="icon" className={styles.icon} onClick={onEdit} aria-label={copy("edit_track")}><Settings /></Button>}
            <MusicPurchase resource={track} type="Track" variant="gallery" />
          </div>
        </div>
        <div className="order-first mx-auto w-[70%] max-w-80 md:order-last md:w-full md:max-w-none">
          <Artwork item={track} eager />
        </div>
      </section>
      {(track.description_html || track.buy_link || track.tags?.length > 0) && (
        <section className={cn(styles.frame, "grid gap-6 border-t py-8 md:grid-cols-[32%_1fr]")}>
          <h2 className={styles.sectionTitle}>{copy("about")}</h2>
          <div className="min-w-0 space-y-5">
            {track.description_html && <div className={styles.description} dangerouslySetInnerHTML={{ __html: track.description_html }} />}
            {track.buy_link && <a href={track.buy_link} target="_blank" rel="noopener noreferrer"
              className="inline-flex items-center gap-2 font-medium underline">{copy("buy_link")} <ArrowUpRight size={16} /></a>}
            <div className="flex flex-wrap gap-2">
              {track.tags?.map(tag => <Button key={tag} asChild variant="outline" size="sm" className="rounded-full shadow-none">
                <Link to={"/tracks?tag=" + encodeURIComponent(tag)}>#{tag}</Link>
              </Button>)}
            </div>
          </div>
        </section>
      )}
      <Shelf items={playlists} title={copy("appears_on")} describe={item => [
        "/playlists/" + item.slug, item.title,
        [playlistTypeLabel(item.playlist_type), getUserDisplayName(item.user), item.release_date?.slice(0, 4),
          item.private && I18n.t("tracks.private_label")].filter(Boolean).join(" · "),
      ]} />
      <RecordComments type="track" slug={track.slug} />
      {adding && <AddToPlaylist track={track} open={adding} onOpenChange={setAdding} />}
    </main>
  )
}

export function PlaylistDetail({ playlist, playing, onPlay, onEdit, onLike, liked, likes, disabled }) {
  useGalleryMetadata(playlist, "playlist")
  const duration = playlist.tracks.reduce((total, track) => total + Number(track.duration || 0), 0)
  const likeLabel = I18n.t(liked ? "audio_player.unlike" : "audio_player.like")
  return (
    <main>
      <section className="bg-primary text-primary-foreground">
        <div className={cn(styles.frame, "grid items-center gap-6 py-8 md:grid-cols-[56%_44%] md:gap-0 md:py-12")}>
          <div className="flex min-w-0 flex-col items-start justify-between gap-7 self-stretch md:pr-6">
            <Metadata item={playlist}>
              <span>{playlistTypeLabel(playlist.playlist_type)}</span>
              <span>{I18n.t("users.artist_page.discography.track_count", { count: playlist.tracks.length })}</span>
              {duration > 0 && <span>{useAudioStore.getState().formatTime(duration)}</span>}
            </Metadata>
            <RecordTitle item={playlist}>
              <PlaylistPreviewBadge playlist={playlist} className="border-current bg-transparent text-current" />
            </RecordTitle>
            <div className="flex flex-wrap items-center gap-1">
              <PlayButton playing={playing} onClick={onPlay} inverted disabled={disabled} />
              <Button variant="ghost" className="h-10 rounded-full" aria-label={likeLabel} aria-pressed={liked} onClick={onLike}>
                <Heart fill={liked ? "currentColor" : "none"} />{likes}
              </Button>
              <ShareButton url={"/playlists/" + playlist.slug} title={playlist.title} />
              {onEdit && <>
                <Button variant="ghost" size="icon" className={styles.icon} onClick={onEdit} aria-label={I18n.t("playlists.edit.dialog.title")}><Settings /></Button>
                <Button asChild variant="ghost" className="rounded-full">
                  <Link to={playlist.release?.urls?.show || "/releases/new?playlist_id=" + playlist.id}>
                    {playlist.release ? <ArrowUpRight /> : <Plus />} {t(playlist.release ? "view_release" : "create_release")}
                  </Link>
                </Button>
              </>}
            </div>
          </div>
          <div className="gallery-vinyl relative order-first ml-[12%] w-[58%] md:order-last md:ml-[8%] md:w-[68%]">
            <Artwork item={playlist} eager className="relative rounded-none shadow-xl" />
          </div>
        </div>
      </section>
      <TrackGallery title={I18n.t("profile.tracks")} tracks={playlist.tracks} heading="h2" ordered>
        <div className="mb-6 flex flex-wrap items-start justify-between gap-4 empty:hidden">
          {playlist.description_html && <div className={styles.description} dangerouslySetInnerHTML={{ __html: playlist.description_html }} />}
          <MusicPurchase resource={playlist} type="Playlist" variant="gallery" />
        </div>
      </TrackGallery>
      <RecordComments type="playlist" slug={playlist.slug} />
    </main>
  )
}
