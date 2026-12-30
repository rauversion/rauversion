import React, { useState } from "react"
import { Link } from "react-router-dom"
import { ArrowLeft, ArrowRight, ArrowUpRight, Pause, Play } from "lucide-react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import Artwork from "./Artwork"
import useMediaPlayback from "./useMediaPlayback"
import { t } from "./TrackGallery"
import * as styles from "./styles"

export function Arrows({ back, forward }) {
  return (
    <div className="flex gap-1">
      <Button variant="ghost" size="icon" className={styles.icon} aria-label={t("previous")} onClick={back} disabled={!back}><ArrowLeft /></Button>
      <Button variant="ghost" size="icon" className={styles.icon} aria-label={t("next")} onClick={forward} disabled={!forward}><ArrowRight /></Button>
    </div>
  )
}

export default function RecordSpotlight({ title, albums, href, subtitle }) {
  const [index, setIndex] = useState(0)
  const album = albums[index] || albums[0]
  const tracks = album?.track_ids || []
  const { playing, toggle } = useMediaPlayback(tracks)
  if (!album) return null

  const Icon = playing ? Pause : Play
  const url = album.href

  return (
    <section className="bg-primary text-primary-foreground" aria-label={title}>
      <div className={cn(styles.frame, "grid items-center gap-7 py-9 sm:grid-cols-[53%_47%] sm:gap-0 lg:py-14")}>
        <div className="flex min-w-0 flex-col items-start justify-between gap-5 self-stretch py-1 sm:pr-6">
          <div className={cn(styles.eyebrow, "gap-x-2")}>
            <span className="size-2 rounded-full bg-current" />
            {href ? <Link to={href} className="inline-flex items-center gap-1 hover:underline">{title}<ArrowUpRight size={15} /></Link> : title}
            {album.badge && <span>/ {album.meta || album.badge}</span>}
          </div>
          <div aria-live="polite" className="w-full text-xl tracking-tight md:text-2xl">
            <h2 className={cn("mb-3 line-clamp-3",
              album.title.length <= 7 ? "text-[clamp(3rem,10vw,9rem)]" : album.title.length <= 22 ? "text-[clamp(2.4rem,6.5vw,6rem)]" : "text-[clamp(2rem,4.5vw,4rem)]",
              styles.detailTitle)}><Link to={url}>{album.title}</Link></h2>
            {album.author_url ? <Link to={album.author_url} className="hover:underline">{album.subtitle}</Link> : album.subtitle}
            {(album.reason || subtitle) && <p className="mt-3 text-base tracking-normal">{album.reason || subtitle}</p>}
          </div>
          <div className="flex w-full items-center gap-3 sm:max-w-sm">
            {tracks.length > 0 && <Button type="button" className="h-11 rounded-full bg-primary-foreground px-6 text-primary shadow-none hover:bg-primary-foreground/90" onClick={toggle}>
              <Icon fill="currentColor" size={15} /> {t(playing ? "pause" : "listen")}
            </Button>}
            <Link className="grid size-11 shrink-0 place-items-center rounded-full border border-current" to={url} aria-label={album.title}><ArrowUpRight /></Link>
            {albums.length > 1 && <Arrows back={() => setIndex((index + albums.length - 1) % albums.length)}
              forward={() => setIndex((index + 1) % albums.length)} />}
          </div>
        </div>
        <Link to={url} className="gallery-vinyl relative order-first ml-[10%] w-[60%] sm:order-last sm:ml-[4%] sm:w-[71%]" aria-label={album.title}>
          <Artwork item={{ id: album.entity_id, artwork_url: album.image_url }} className="relative rounded-none shadow-xl" />
        </Link>
      </div>
    </section>
  )
}
