import React from "react"
import { Link } from "react-router-dom"
import { ArrowUpRight, Heart, Pause, Play } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious } from "@/components/ui/carousel"
import { cn } from "@/lib/utils"
import I18n from "@/stores/locales"
import Artwork from "../gallery/Artwork"
import useMediaPlayback from "../gallery/useMediaPlayback"
import { t } from "../gallery/TrackGallery"
import * as styles from "../gallery/styles"

const arrows = cn(styles.icon, "static translate-y-0")
const copy = key => I18n.t("home.personalized." + key)
const isSingle = item => item.entity_type === "track" || item.entity_type === "podcast"

function Cover({ item, className }) {
  if (item.entity_type === "likes") return (
    <span className={cn("grid aspect-square place-items-center rounded-[3px] bg-primary text-primary-foreground", className)}>
      <Heart className="size-[42%] fill-current" />
    </span>
  )
  return <Artwork item={{ id: item.entity_id, artwork_url: item.image_url }} className={className} />
}

function MediaItem({ item, compact = false, quick = false, queue, showReason }) {
  const { active, playing, toggle } = useMediaPlayback(item.track_ids, { single: isSingle(item), queue })
  const Icon = playing ? Pause : Play
  const meta = item.meta?.startsWith(item.badge) ? item.meta :
    [item.badge, item.meta !== item.subtitle && item.meta].filter(Boolean).join(" · ")

  return (
    <article className={cn("group relative min-w-0", compact && "flex items-center gap-3", quick && "@max-lg:gap-2")}>
      <Cover item={item} className={cn(compact ? "size-14 shrink-0 @lg:size-16" : "mb-3 w-full", quick && "@max-lg:size-11")} />
      <div className="min-w-0 flex-1">
        {!compact && <p className={cn(styles.mono, "mb-1 truncate uppercase text-muted-foreground")}>{meta}</p>}
        <h3 className={cn(styles.title, compact && "md:text-base xl:text-lg", quick && "@max-lg:text-sm", active && "text-primary dark:text-ring")}>
          <Link to={item.href} className="after:absolute after:inset-0 hover:underline" title={item.title}>{item.title}</Link>
        </h3>
        <p className={cn(styles.artist, compact && "xl:text-sm", quick && "@max-lg:text-xs")}>{item.subtitle || item.meta}</p>
        {compact && <p className={cn(styles.mono, "mt-0.5 truncate uppercase text-muted-foreground", quick && "@max-lg:hidden")}>{quick ? item.badge : meta}</p>}
        {showReason && item.reason && <p className="mt-1 line-clamp-2 text-sm text-primary dark:text-ring">{item.reason}</p>}
      </div>
      {item.playable && item.primary_track_id && (
        <Button type="button" variant={active || !compact ? "default" : "ghost"} size="icon" onClick={toggle}
          aria-label={t(playing ? "pause" : "play") + " · " + item.title}
          className={cn("rounded-full shadow-none [&_svg]:fill-current",
            compact ? "relative shrink-0" : "absolute left-2 top-2 size-10 @lg:left-3 @lg:top-3 @lg:size-11",
            quick && "absolute left-0 size-11 rounded-[3px] @lg:size-16",
            quick && !active && "bg-black/40 text-white hover:bg-black/60 hover:text-white",
            quick && active && "bg-primary/85",
            !active && !compact && "bg-black/80 text-white hover:bg-primary hover:text-primary-foreground",
            !active && "pointer-fine:opacity-0 group-hover:opacity-100 group-focus-within:opacity-100")}>
          <Icon />
        </Button>
      )}
    </article>
  )
}

export function QuickAccess({ items }) {
  return (
    <section className="py-7 @lg:pb-10">
      <h2 className="text-2xl font-semibold leading-tight tracking-[-.045em] @lg:text-3xl">{copy("quick_access.title")}</h2>
      <p className="mt-1 text-sm text-muted-foreground">{copy("quick_access.subtitle")}</p>
      <div className="mt-5 grid grid-cols-2 gap-x-[3%] gap-y-4 @3xl:grid-cols-3 @6xl:grid-cols-4">
        {items.map(item => <MediaItem key={item.id} item={item} compact quick />)}
      </div>
    </section>
  )
}

function Story({ item, list }) {
  const article = item.entity_type === "article"
  return (
    <Link to={item.href} className={cn("group block min-w-0", list && "flex items-center gap-4 @lg:gap-6")}>
      <Cover item={item} className={cn(article ? "aspect-[16/9]" : "aspect-[4/3]", list ? "w-[28%] max-w-52 shrink-0" : "mb-4")} />
      <div className="min-w-0">
        <div className={cn(styles.eyebrow, "gap-x-2 text-muted-foreground")}>
          {item.secondary_meta && <span className="font-semibold text-primary dark:text-ring">{item.secondary_meta}</span>}
          <time dateTime={item.timestamp}>{item.meta}</time>
        </div>
        <h3 className="mt-2 flex items-start gap-2 font-semibold leading-[1.1] tracking-[-.045em] group-hover:underline @md:text-xl @3xl:text-2xl @6xl:text-3xl">
          <span className="line-clamp-3 flex-1 [overflow-wrap:anywhere]">{item.title}</span>
          <ArrowUpRight className="size-5 shrink-0 text-primary @3xl:size-6 dark:text-ring" />
        </h3>
        {item.description && <p className={cn("mt-2 line-clamp-2 text-sm text-muted-foreground [overflow-wrap:anywhere] @3xl:text-base", list && "@max-lg:hidden")}>{item.description}</p>}
        <div className="mt-3 flex items-center gap-2 text-sm">
          {item.author_avatar_url && <Artwork item={{ id: item.entity_id, artwork_url: item.author_avatar_url }} className="size-6 shrink-0 rounded-full" />}
          <span className="truncate">{item.subtitle}</span>
        </div>
        {item.reason && <p className="mt-1 text-sm text-primary dark:text-ring">{item.reason}</p>}
      </div>
    </Link>
  )
}

export default function PersonalizedShelf({ section, list }) {
  const { title, subtitle, href, items, layout } = section
  const media = layout === "media"
  const singles = items.every(isSingle)
  const queue = singles ? items.filter(item => item.playable).map(item => item.primary_track_id) : null
  const rows = list || section.id === "most_played_tracks"

  function render(item) {
    return media
      ? <MediaItem item={item} queue={queue} compact={rows} showReason={section.id === "podcasts_for_you"} />
      : <Story item={item} list={rows} />
  }

  const heading = (
    <div className="mb-6">
      <div className="flex items-center justify-between gap-3">
        <h2 className="min-w-0 text-balance text-3xl font-semibold leading-[1.03] tracking-[-.05em] @3xl:text-4xl @5xl:text-5xl">
          {href ? <Link className="inline-flex items-center gap-2 hover:text-primary dark:hover:text-ring" to={href}>
            {title}<ArrowUpRight className="size-5 shrink-0 @3xl:size-7" />
          </Link> : title}
        </h2>
        {!rows && <div className="-mr-2 flex shrink-0 [&:not(:has(button:enabled))]:hidden">
          <CarouselPrevious variant="ghost" className={arrows} aria-label={t("previous")} />
          <CarouselNext variant="ghost" className={arrows} aria-label={t("next")} />
        </div>}
      </div>
      {subtitle && <p className="mt-2 max-w-2xl text-sm text-muted-foreground @lg:text-base">{subtitle}</p>}
    </div>
  )

  return (
    <section className="py-9 @lg:py-12 [&+section]:border-t">
      {rows ? (
        <>
          {heading}
          <div className={cn("grid gap-x-[5%] gap-y-5", media && "@3xl:grid-cols-2")}>
            {items.map(item => <div key={item.id} className="min-w-0">{render(item)}</div>)}
          </div>
        </>
      ) : (
        <Carousel opts={{ align: "start", slidesToScroll: "auto" }} aria-label={title}>
          {heading}
          <CarouselContent className="-ml-4 @3xl:-ml-6">
            {items.map(item => (
              <CarouselItem key={item.id} className={cn("pl-4 @3xl:pl-6",
                media ? "basis-1/2 @2xl:basis-1/3 @4xl:basis-1/4" : "basis-full @lg:basis-1/2 @4xl:basis-1/3",
                layout === "event" && "@6xl:basis-1/4")}>
                {render(item)}
              </CarouselItem>
            ))}
          </CarouselContent>
        </Carousel>
      )}
    </section>
  )
}
