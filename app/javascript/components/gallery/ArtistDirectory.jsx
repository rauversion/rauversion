import React from "react"
import { Link } from "react-router-dom"
import { ArrowUpRight, Asterisk } from "lucide-react"
import { Skeleton } from "@/components/ui/skeleton"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { getUserDisplayName } from "@/utils/userDisplayName"
import { useInfiniteScroll } from "@/hooks/useInfiniteScroll"
import I18n from "@/stores/locales"
import Artwork from "./Artwork"
import { GalleryHeading, GalleryError, t, useGalleryView } from "./TrackGallery"
import SearchField, { CategoryFilter, useCatalogFilters } from "./SearchField"
import * as styles from "./styles"

function Artist({ artist, list, eager }) {
  const name = getUserDisplayName(artist)
  const location = [artist.city, artist.country].filter(Boolean).join(", ")
  const handle = "@" + artist.username
  const year = artist.created_at?.slice(0, 4)

  return (
    <Link to={"/" + artist.username} className={cn("group min-w-0",
      list ? "flex items-center gap-3 border-t py-3 last:border-b md:gap-6" : "block")}>
      <div className={cn("relative", list ? "size-14 shrink-0 md:size-20" : "mb-3")}>
        <Artwork item={artist} eager={eager} small={list} />
        {artist.featured && <span className={cn("absolute grid size-7 place-items-center rounded-full bg-primary text-primary-foreground",
          list ? "-right-1 -bottom-1 size-5" : "top-2 left-2 sm:top-3 sm:left-3")} title={I18n.t("artists.featured_badge")}>
          <Asterisk strokeWidth={3} className={list ? "size-4" : "size-5"} />
          <span className="sr-only">{I18n.t("artists.featured_badge")}</span>
        </span>}
      </div>
      <div className={cn("min-w-0", list && "flex-1")}>
        <div className="flex items-center justify-between gap-1">
          <span title={name} className={cn(styles.title, "group-hover:underline")}>{name}</span>
          {!list && <ArrowUpRight className="size-4 shrink-0 text-primary sm:size-5 dark:text-ring" />}
        </div>
        <span className={styles.artist}>{location || (artist.username !== name || !year ? handle : I18n.t("artists.member_since", { year }))}</span>
        {list && year && location && <span className="hidden text-xs text-muted-foreground lg:block">{I18n.t("artists.member_since", { year })}</span>}
      </div>
      {list && <div className="hidden min-w-0 flex-1 text-sm text-muted-foreground lg:block">
        {location && <span>{handle}</span>}
        <p className="line-clamp-2 [overflow-wrap:anywhere]">{artist.bio}</p>
      </div>}
      <div className={cn(styles.eyebrow, "gap-x-2 text-muted-foreground", list ? "flex-col items-end sm:flex-row sm:gap-x-4" : "mt-2")}>
        {artist.label && <span className="text-primary dark:text-ring">{t("label")}</span>}
        {artist.tracks_count != null && <span>{artist.tracks_count} {t("stats.tracks", { count: artist.tracks_count })}</span>}
        {artist.followers_count != null && <span>{artist.followers_count} {t("stats.followers", { count: artist.followers_count })}</span>}
      </div>
      {list && <ArrowUpRight className="hidden size-5 text-primary sm:block dark:text-ring" />}
    </Link>
  )
}

export function ArtistItems({ artists, view }) {
  return (
    <div className={view === "grid" ? styles.grid : undefined}>
      {artists.map((artist, index) => <Artist key={artist.id} artist={artist} list={view === "list"} eager={index < 4} />)}
    </div>
  )
}

export default function ArtistDirectory() {
  const categories = { featured: t("featured_artists"), labels: t("labels") }
  const { query, type, chooseType, changeQuery } = useCatalogFilters(categories)
  const [view, chooseView] = useGalleryView("rv-artists")
  const params = new URLSearchParams({ term: query, category: type, catalog: true })
  const { items, data, loading, hasMore, lastElementRef, refresh } = useInfiniteScroll("/artists.json?" + params)
  const title = I18n.t("artists.title")

  return (
    <main className={cn(styles.frame, "py-8 md:py-10")}>
      <GalleryHeading title={title} count={data?.metadata.total_count} view={view} chooseView={chooseView} />
      <div className="mb-7 flex flex-col-reverse justify-between gap-4 sm:flex-row sm:items-center">
        <CategoryFilter categories={categories} label={title} value={type} onChange={chooseType} />
        <SearchField compact query={query} onSearch={changeQuery} />
      </div>
      {!data && loading && <div className={view === "grid" ? styles.grid : undefined} aria-hidden>
        {[0, 1, 2, 3].map(i => <Skeleton key={i} className={view === "grid" ? "aspect-square" : "mb-3 h-20"} />)}
      </div>}
      {!data && !loading && <GalleryError retry={refresh} />}
      <ArtistItems artists={items} view={view} />
      {hasMore && items.length > 0 && <div className="h-px" ref={lastElementRef} />}
      {loading && <div className={styles.notice} role="status">{I18n.t("artists.loading_more")}</div>}
      {data && !loading && !items.length && <div className={styles.notice} role="status">
        {I18n.t("artists.no_artists")}
        {(query || type !== "all") && <Button asChild variant="link" className="dark:text-ring"><Link to="/artists">{t("clear_filters")}</Link></Button>}
      </div>}
    </main>
  )
}
