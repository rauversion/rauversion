import React from "react"
import { Link } from "react-router-dom"
import { ArrowUpRight, Copy, Lock, Plus } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useToast } from "@/hooks/use-toast"
import { cn } from "@/lib/utils"
import I18n from "@/stores/locales"
import Artwork from "../../gallery/Artwork"
import * as styles from "../../gallery/styles"
import { t } from "./shared"

function Result({ item, playlist = false }) {
  const { toast } = useToast()
  const path = (playlist ? "/playlists/" : "/tracks/") + item.slug
  const url = window.location.origin + path
  const share = new URLSearchParams({ url, text: item.title })

  async function copy() {
    try {
      await navigator.clipboard.writeText(url)
      toast({ description: t("messages.link_copied") })
    } catch {
      toast({ description: t("messages.copy_error"), variant: "destructive" })
    }
  }

  return (
    <article className="flex flex-wrap items-center gap-x-5 gap-y-4 py-6">
      <Artwork item={item} className="size-20 shrink-0 sm:size-28" />
      <div className="min-w-0 flex-1 basis-[50%] md:basis-0">
        <div className={cn(styles.eyebrow, "mb-1 text-muted-foreground")}>
          {playlist ? t("controls.playlist_types." + (item.playlist_type || "playlist")) : item.user?.username}
          {item.dj_set && <span>{I18n.t("tracks.dj_sets.badge")}</span>}
          {item.private && <span className="inline-flex items-center gap-1"><Lock className="size-3" />{t("controls.private")}</span>}
        </div>
        <h2 className="truncate text-2xl font-semibold tracking-[-.045em]" title={item.title}>{item.title}</h2>
        <Link to={path} className="mt-1 inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline dark:text-ring">
          {t(playlist ? "share.go_to_playlist" : "share.go_to_track")} <ArrowUpRight className="size-4" />
        </Link>
      </div>
      <div className="flex w-full flex-wrap gap-2 md:w-auto">
        <Button type="button" className={cn(styles.pill, "px-4")} variant="secondary" onClick={copy}>
          <Copy />{t(playlist ? "share.copy_playlist_link" : "share.copy_link")}
        </Button>
        {!playlist && <Button asChild variant="ghost" className={cn(styles.pill, "px-3")}>
          <a href={"https://twitter.com/intent/tweet?" + share} target="_blank" rel="noopener noreferrer">
            {t("share.share_twitter")} <ArrowUpRight />
          </a>
        </Button>}
      </div>
    </article>
  )
}

export default function ShareStep({ result, restart }) {
  return (
    <div className="mx-auto max-w-5xl">
      <div className="divide-y">
        {result.playlist && <Result item={result.playlist} playlist />}
        {result.tracks.map(track => <Result key={track.id} item={track} />)}
      </div>
      <Button type="button" className={cn(styles.pill, "mt-6")} onClick={restart}>
        <Plus />{t("share.another")}
      </Button>
    </div>
  )
}
