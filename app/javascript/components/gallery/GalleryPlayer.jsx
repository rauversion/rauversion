import React from "react"
import { Link } from "react-router-dom"
import { PanelRightOpen, Pause, Play, SkipBack, SkipForward } from "lucide-react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import TrackPreviewBadge from "../tracks/TrackPreviewBadge"
import PlayerQueueSheet from "../player_queue_sheet"
import { useSavedTrackIds } from "@/hooks/useSavedTracks"
import useTrackVideoSidebarStore from "@/stores/trackVideoSidebarStore"
import I18n from "@/stores/locales"
import Artwork from "./Artwork"
import Timeline from "./Timeline"
import { SaveButton, t } from "./TrackGallery"
import * as styles from "./styles"

export default function GalleryPlayer({ track, playing, position, duration, previous, next, toggle, onSeek, formatTime, children }) {
  const saved = useSavedTrackIds()
  const { isOpen, open, close } = useTrackVideoSidebarStore()
  const panelLabel = I18n.t("track_video_sidebar.track_details")
  const Icon = playing ? Pause : Play

  return (
    <div className={cn(styles.frame, "flex flex-wrap items-center gap-x-1 pt-3 pb-[env(safe-area-inset-bottom)] md:flex-nowrap md:gap-4 md:py-4 xl:gap-7")}>
      <div className="flex min-w-0 flex-1 items-center gap-3 md:w-1/4 md:flex-none">
        <Link to={track.url} aria-label={track.title} className="hidden size-11 shrink-0 min-[420px]:block lg:size-14">
          <Artwork item={track} small eager />
        </Link>
        <div className="min-w-0">
          <Link className={cn(styles.title, "md:text-base xl:text-lg")} to={track.url} title={track.title}>{track.title}</Link>
          <Link className={cn(styles.artist, "hover:underline xl:text-sm")} to={track.user_url}>{track.artist_name || track.user_username}</Link>
          <TrackPreviewBadge track={track} compact className="dark:text-ring" />
        </div>
      </div>
      <div className="flex items-center gap-0.5 max-[385px]:[&>button]:size-8 [&_svg]:fill-current">
        <Button size="icon" variant="ghost" className="rounded-full" aria-label={t("previous")} onClick={previous}><SkipBack /></Button>
        <Button size="icon" className={cn(styles.icon, "shadow-none sm:size-11")} aria-label={t(playing ? "pause" : "play")} onClick={toggle}><Icon /></Button>
        <Button size="icon" variant="ghost" className="rounded-full" aria-label={t("next")} onClick={next}><SkipForward /></Button>
      </div>
      <Timeline track={track} position={position} duration={duration || track.duration || 0} onSeek={onSeek} formatTime={formatTime} />
      <div className="-mr-2 flex items-center max-[385px]:[&>button]:size-8">
        <div className="mr-2 hidden lg:block">{children}</div>
        <SaveButton track={track} saved={saved} />
        <Button size="icon" variant="ghost" className={cn(styles.icon, isOpen && "text-primary dark:text-ring")}
          title={panelLabel} aria-label={panelLabel} aria-expanded={isOpen} onClick={isOpen ? close : open}>
          <PanelRightOpen />
        </Button>
        <PlayerQueueSheet />
      </div>
    </div>
  )
}
