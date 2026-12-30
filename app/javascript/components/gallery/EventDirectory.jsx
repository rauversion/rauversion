import React from "react"
import { Link, useLocation, useSearchParams } from "react-router-dom"
import { ArrowUpRight } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import { cn } from "@/lib/utils"
import { useInfiniteScroll } from "@/hooks/useInfiniteScroll"
import { usePageMetadata } from "@/hooks/usePageMetadata"
import I18n from "@/stores/locales"
import { getUserDisplayName } from "@/utils/userDisplayName"
import Artwork from "./Artwork"
import { GalleryHeading, GalleryError, t, useGalleryView } from "./TrackGallery"
import SearchField, { CategoryFilter, useCatalogFilters } from "./SearchField"
import { clockTime, eventDate, eventPeriod } from "./eventDates"
import * as styles from "./styles"

function DateStamp({ event, list }) {
  const start = event.event_start
  return (
    <time dateTime={start} className={cn("flex flex-col items-center justify-center font-bold leading-none",
      list ? "w-12 shrink-0 md:w-20" : "absolute left-2 top-2 size-11 bg-white text-black md:left-4 md:top-4 md:size-16")}>
      <span className="text-[23px] leading-none tracking-[-.065em] tabular-nums md:text-4xl md:leading-none">{eventDate(event, start, { day: "2-digit" })}</span>
      <span className={cn("mt-0.5 text-[10px] uppercase tracking-wider text-primary md:text-xs", list && "dark:text-ring")}>
        {eventDate(event, start, { month: "short" }).replace(".", "")}
      </span>
    </time>
  )
}

function EventItem({ event, list, eager }) {
  const { search } = useLocation()
  const live = eventPeriod(event) === "live"
  const place = event.online ? I18n.t("events.online") : event.location_hidden ? t("events.hidden") :
    [event.venue, event.city].filter(Boolean).join(", ") || event.location
  const organizer = getUserDisplayName(event.author)
  const weekday = eventDate(event, event.event_start, { weekday: "short" })
  const year = eventDate(event, event.event_start, { year: "numeric" })

  return (
    <Link to={"/events/" + event.slug} state={{ eventFilters: search }} className={cn("group min-w-0",
      list ? "flex items-center gap-3 border-t py-4 last:border-b md:gap-6" : "block")}>
      {list && <DateStamp event={event} list />}
      <div className={cn("relative", list ? "w-16 shrink-0 sm:w-28 lg:w-36" : "mb-3 md:mb-4")}>
        <Artwork item={event} className="aspect-[4/3]" eager={eager} small={list} />
        {!list && <DateStamp event={event} />}
      </div>
      <div className="min-w-0 flex-1">
        <div className={cn(styles.eyebrow, "mb-1 gap-x-2 text-primary dark:text-ring")}>
          {live && <span className="inline-flex items-center gap-1"><span className="size-1.5 rounded-full bg-current" />{t("events.live")}</span>}
          <span>{weekday} {clockTime(event, event.event_start)} · {year}</span>
        </div>
        <div className="flex items-start justify-between gap-1">
          <h2 title={event.title} className="line-clamp-2 text-lg font-semibold leading-tight tracking-[-.045em] [overflow-wrap:anywhere] group-hover:underline md:text-2xl xl:text-3xl">{event.title}</h2>
          {!list && <ArrowUpRight className="mt-0.5 size-4 shrink-0 text-primary md:size-6 dark:text-ring" />}
        </div>
        <span className={cn(styles.artist, "mt-1")}>{place || organizer}</span>
        {list && event.description && <p className="mt-1 hidden truncate text-sm text-muted-foreground md:block">{event.description}</p>}
      </div>
      {place && organizer && <span className={cn(styles.artist, list ? "hidden w-1/5 text-right lg:block" : "mt-0.5 text-xs xl:text-sm")}>{organizer}</span>}
      {list && <ArrowUpRight className="size-5 shrink-0 text-primary dark:text-ring" />}
    </Link>
  )
}

const modes = ["physical", "digital", "hybrid"]

export default function EventDirectory() {
  const [search, setSearch] = useSearchParams()
  const mode = modes.includes(search.get("mode")) ? search.get("mode") : "all"
  function chooseMode(value) {
    const next = new URLSearchParams(search)
    if (value === "all") next.delete("mode")
    else next.set("mode", value)
    setSearch(next)
  }

  const categories = { upcoming: t("events.upcoming"), past: t("events.past") }
  const { query, type, changeQuery, chooseType } = useCatalogFilters(categories)
  const [view, chooseView] = useGalleryView("rv-events")
  const params = new URLSearchParams({ catalog: true, period: type, term: query })
  if (mode !== "all") params.set("mode", mode)
  const { items, loading, data, hasMore, lastElementRef, refresh } = useInfiniteScroll("/events.json?" + params)
  const title = I18n.t("menu.events")
  usePageMetadata(data?.seo)

  return (
    <main className={cn(styles.frame, "py-8 md:py-10")}>
      <GalleryHeading title={title} count={data?.metadata.total_count} view={view} chooseView={chooseView} />
      <div className="mb-7 flex flex-col-reverse justify-between gap-4 lg:flex-row lg:items-center">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <CategoryFilter categories={categories} value={type} onChange={chooseType} label={title} />
          <Select value={mode} onValueChange={chooseMode}>
            <SelectTrigger aria-label={t("navigation.event_mode")} className={cn("w-auto gap-2 rounded-full border-0 font-medium shadow-none hover:bg-muted",
              mode !== "all" && "text-primary dark:text-ring")}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{t("navigation.all_modes")}</SelectItem>
              {modes.map(value => <SelectItem key={value} value={value}>{t("navigation." + value)}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <SearchField query={query} onSearch={changeQuery} compact label={t("events.search")} />
      </div>
      <div className={view === "grid" ? cn(styles.grid, "sm:grid-cols-3 lg:grid-cols-4") : undefined} aria-busy={loading}>
        {!data && loading && [0, 1, 2, 3].map(i => <Skeleton key={i} className={view === "grid" ? "aspect-[4/3]" : "mb-3 h-24"} />)}
        {items.map((event, index) => <EventItem key={event.id} event={event} list={view === "list"} eager={index < 4} />)}
      </div>
      {hasMore && items.length > 0 && <div className="h-px" ref={lastElementRef} />}
      {loading && <div className={styles.notice} role="status">{I18n.t("events.loading")}</div>}
      {!loading && !data && <GalleryError retry={refresh} />}
      {!loading && data && !items.length && <div className={styles.notice} role="status">
        {t(type === "upcoming" && !query ? "events.no_upcoming" : "events.empty")}
        {(query || type !== "all" || mode !== "all") && <Button asChild variant="link" className="dark:text-ring"><Link to="/events">{t("clear_filters")}</Link></Button>}
      </div>}
    </main>
  )
}
