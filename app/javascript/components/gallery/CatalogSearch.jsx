import React from "react"
import { Link } from "react-router-dom"
import { post } from "@rails/request.js"
import { useInfiniteQuery } from "@tanstack/react-query"
import { ArrowUpRight } from "lucide-react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import I18n from "@/stores/locales"
import useAuthStore from "@/stores/authStore"
import SearchField, { CategoryFilter, useCatalogFilters } from "./SearchField"
import { GalleryError, GalleryHeading, GalleryLoading, GalleryViewToggle, TrackItems, t, useGalleryView } from "./TrackGallery"
import { ArtistItems } from "./ArtistDirectory"
import { Record } from "./RecordCollection"
import { ShareButton } from "./RecordDetail"
import { useCollection } from "./GalleryHome"
import * as styles from "./styles"

function Suggestions({ view, chooseView }) {
  const recent = useCollection("gallery")
  const artists = useCollection("artists")
  return (
    <>
      <div className={cn(styles.frame, "mt-4 flex items-center justify-between gap-3 text-sm text-muted-foreground")}>
        {t("search_hint")}
        <GalleryViewToggle view={view} chooseView={chooseView} />
      </div>
      {recent.isPending && <GalleryLoading />}
      {recent.isError && <GalleryError retry={() => recent.refetch()} />}
      {recent.data?.tracks?.length > 0 && (
        <section className={cn(styles.frame, "border-b py-9 md:py-12")}>
          <GalleryHeading title={t("releases")} heading="h2">
            <Link to="/tracks?sort=latest" className="inline-flex items-center gap-1 text-sm hover:underline">
              {t("catalog")} <ArrowUpRight size={16} />
            </Link>
          </GalleryHeading>
          <TrackItems tracks={recent.data.tracks} view={view} />
        </section>
      )}
      {artists.data?.collection?.length > 0 && (
        <section className={cn(styles.frame, "py-9 md:py-12")}>
          <GalleryHeading title={I18n.t("artists.title")} heading="h2">
            <Link to="/artists" className="inline-flex items-center gap-1 text-sm hover:underline">
              {t("see_all")} <ArrowUpRight size={16} />
            </Link>
          </GalleryHeading>
          <ArtistItems artists={artists.data.collection.slice(0, 4)} view={view} />
        </section>
      )}
    </>
  )
}

function Items({ type, items, view }) {
  if (type === "tracks") return <TrackItems tracks={items} view={view} />
  if (type === "artists") return <ArtistItems artists={items} view={view} />
  return (
    <div className={view === "grid" ? styles.grid : undefined}>
      {items.map((item, index) => (
        <Record key={item.id} item={item} list={view === "list"} eager={index < 4}
          actions={<ShareButton url={item.url} title={item.title} />} />
      ))}
    </div>
  )
}

function Results({ query, type, categories, chooseType, view, chooseView }) {
  const userId = useAuthStore(state => state.currentUser?.id)
  const all = type === "all"
  const resource = key => key === "artists" ? "users" : key
  const results = useInfiniteQuery({
    queryKey: ["catalog-search", window.ENV.TENANT_ID, userId, query, type],
    initialPageParam: 1,
    queryFn: async ({ pageParam, signal }) => {
      const response = await post("/search", {
        body: JSON.stringify({ q: query, type: all ? undefined : resource(type), page: pageParam, per: all ? 4 : 12 }),
        contentType: "application/json", responseKind: "json", signal,
      })
      if (!response.ok) throw new Error("Search failed")
      return response.json
    },
    getNextPageParam: page => all ? undefined : page.metadata[resource(type)].next_page,
    staleTime: 30_000,
    retry: 1,
  })

  const pages = results.data?.pages || []
  const groups = Object.keys(categories)
    .filter(key => all || key === type)
    .map(key => ({
      key, title: categories[key],
      count: pages[0]?.metadata[resource(key)].total_count,
      items: pages.flatMap(page => page[resource(key)]),
    }))
    .filter(group => group.items.length)

  return (
    <>
      <div className={cn(styles.frame, "mt-5 flex items-center justify-between gap-2 max-sm:flex-wrap")}>
        <CategoryFilter categories={categories} label={t("result_type")} value={type} onChange={chooseType} />
        <GalleryViewToggle view={view} chooseView={chooseView} />
      </div>
      {results.isPending && <GalleryLoading />}
      {groups.map(group => (
        <section key={group.key} className={cn(styles.frame, "border-b py-8 md:py-12")} aria-label={group.title}>
          <GalleryHeading heading="h2" title={group.title} count={group.count}>
            {all && group.count > group.items.length && (
              <Button variant="link" className="h-9 px-0 dark:text-ring" onClick={() => chooseType(group.key)}
                aria-label={t("see_results", { type: group.title })}>{t("see_all")} <ArrowUpRight /></Button>
            )}
          </GalleryHeading>
          <Items type={group.key} items={group.items} view={all && groups.length > 1 && group.items.length === 1 ? "list" : view} />
        </section>
      ))}
      {results.isError && <GalleryError retry={() => results.isFetchNextPageError ? results.fetchNextPage() : results.refetch()} />}
      {results.isSuccess && !groups.length && (
        <div role="status" className={cn(styles.frame, "py-14 md:py-20")}>
          <h2 className={styles.sectionTitle}>{t("no_results")}</h2>
          {all ? <p className="mt-3 text-muted-foreground">{t("try_another")}</p> :
            <Button variant="link" className="mt-2 px-0 dark:text-ring" onClick={() => chooseType("all")}>{t("all_results")} <ArrowUpRight /></Button>}
        </div>
      )}
      {results.hasNextPage && !results.isError && (
        <div className={cn(styles.frame, "py-7")}>
          <Button variant="outline" className="rounded-full shadow-none" disabled={results.isFetchingNextPage}
            onClick={() => results.fetchNextPage()}>{t(results.isFetchingNextPage ? "loading" : "more")}</Button>
        </div>
      )}
    </>
  )
}

export default function CatalogSearch() {
  const categories = { tracks: I18n.t("profile.tracks"), artists: I18n.t("artists.title"), playlists: I18n.t("playlists.title") }
  const { query, type, chooseType, changeQuery } = useCatalogFilters(categories)
  const [view, chooseView] = useGalleryView("rv-search")
  return (
    <main className="py-8 md:py-10">
      <header className={styles.frame}>
        <h1 className="sr-only">{t("search")}</h1>
        <SearchField query={query} onSearch={value => changeQuery(value, value ? type : "all")} />
      </header>
      {query ? <Results {...{ query, type, categories, chooseType, view, chooseView }} /> :
        <Suggestions view={view} chooseView={chooseView} />}
    </main>
  )
}
