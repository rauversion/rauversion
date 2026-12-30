import React, { useEffect, useState } from "react"
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom"
import { ChevronDown, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Skeleton } from "@/components/ui/skeleton"
import { useInfiniteScroll } from "@/hooks/useInfiniteScroll"
import { usePageMetadata } from "@/hooks/usePageMetadata"
import { cn } from "@/lib/utils"
import I18n from "@/stores/locales"
import { GalleryHeading, GalleryError, t, useGalleryView } from "./TrackGallery"
import SearchField, { CategoryFilter } from "./SearchField"
import { ArticleCards, sectionName } from "./ArticleCards"
import * as styles from "./styles"

function MagazineFilters({ data, category, tag, query }) {
  const navigate = useNavigate()
  // Keep the controls in place while changing sections or searching.
  const [options, setOptions] = useState({ sections: {}, tags: [] })
  useEffect(() => {
    if (!data) return
    setOptions({
      sections: Object.fromEntries(data.categories.map(item => [item.section_key, sectionName(item)])),
      tags: data.popular_tags,
    })
  }, [data])

  function update(section, topic, term, replace = false) {
    const params = new URLSearchParams()
    if (topic) params.set("tag", topic)
    if (term) params.set("q", term)
    const pathname = section === "all" ? "/articles" : "/articles/c/" + encodeURIComponent(section)
    navigate({ pathname, search: params.toString() }, { replace })
  }

  return (
    <div className="mb-6 flex flex-col-reverse justify-between gap-4 md:flex-row md:items-center md:gap-6">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <CategoryFilter categories={options.sections} value={category} label={t("magazine.sections")}
          onChange={next => update(next, tag, query)} />
        {tag ? (
          <Button variant="outline" size="sm" className="max-w-full rounded-full shadow-none" onClick={() => update(category, "", query)}>
            <span className="truncate">#{tag}</span><X />
          </Button>
        ) : options.tags.length > 0 && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="sm" className="rounded-full">{t("magazine.tags")} <ChevronDown /></Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start">
              {options.tags.map(item => (
                <DropdownMenuItem key={item.tag} onSelect={() => update(category, item.tag, query)} className="justify-between gap-5">
                  <span>#{item.tag}</span><span className={styles.mono}>{item.count}</span>
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </div>
      <div className="shrink-0">
        <SearchField compact label={t("magazine.search")} query={query} onSearch={value => update(category, tag, value, true)} />
      </div>
    </div>
  )
}

export default function Magazine({ profile = false }) {
  const { categorySlug, username } = useParams()
  const [params] = useSearchParams()
  const category = categorySlug || params.get("category") || ""
  const tag = params.get("tag") || ""
  const query = params.get("q")?.trim() || ""
  const filters = new URLSearchParams({ catalog: true, category, tag, term: query })
  const path = profile ? "/" + username + "/articles.json?catalog=true" : "/articles.json?" + filters
  const { items, data, loading, hasMore, lastElementRef, refresh } = useInfiniteScroll(path)
  const [view, chooseView] = useGalleryView("rv-magazine")
  const Container = profile ? "section" : "main"
  const lead = !profile && !query && !tag
  usePageMetadata(data?.seo)

  return (
    <Container className={cn(styles.frame, "py-8 md:py-10")}>
      <GalleryHeading title={I18n.t(profile ? "profile.articles" : "menu.magazine")} count={data?.metadata.total_count}
        heading={profile ? "h2" : "h1"} view={view} chooseView={chooseView} />
      {!profile && <MagazineFilters category={data?.section || category || "all"} data={data} query={query} tag={tag} />}
      {!data && loading && <Skeleton className={cn(view === "grid" ? "aspect-video md:w-[55%]" : "h-28")} />}
      <ArticleCards articles={items} heading={profile ? "h3" : "h2"} list={view === "list"} lead={lead} directory />
      {hasMore && items.length > 0 && <div ref={lastElementRef} className="h-px" />}
      {loading && <div className={styles.notice} role="status">{I18n.t("articles.loading")}</div>}
      {!loading && !data && <GalleryError retry={refresh} />}
      {!loading && data && !items.length && <div className={styles.notice} role="status">
        {I18n.t("articles.no_articles")}
        {!profile && (query || tag || category) && <Button asChild variant="link" className="dark:text-ring"><Link to="/articles">{t("clear_filters")}</Link></Button>}
      </div>}
    </Container>
  )
}
