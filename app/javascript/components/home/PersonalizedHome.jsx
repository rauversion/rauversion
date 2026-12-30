import React from "react"
import { useQuery } from "@tanstack/react-query"
import { get } from "@rails/request.js"
import { Link } from "react-router-dom"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import I18n, { useLocaleStore } from "@/stores/locales"
import { getUserDisplayName } from "@/utils/userDisplayName"
import Artwork from "../gallery/Artwork"
import RecordSpotlight from "../gallery/RecordSpotlight"
import { CategoryFilter, useCatalogFilters } from "../gallery/SearchField"
import { GalleryError, GalleryLoading, GalleryViewToggle, t, useGalleryView } from "../gallery/TrackGallery"
import * as styles from "../gallery/styles"
import PersonalizedShelf, { QuickAccess } from "./PersonalizedShelf"

const copy = key => I18n.t("home.personalized." + key)
const stats = ["recent_listens_count", "liked_tracks_count", "followed_artists_count", "upcoming_events_count"]

function PersonalHeader({ user, activity, toggle }) {
  const hour = new Date().getHours()
  const greeting = copy("greetings." + (hour < 12 ? "morning" : hour < 19 ? "afternoon" : "evening"))
  const format = new Intl.NumberFormat(I18n.locale, { minimumIntegerDigits: 2, useGrouping: false })
  const compact = new Intl.NumberFormat(I18n.locale, { notation: "compact", maximumFractionDigits: 1 })

  return (
    <header className="grid items-center gap-6 @3xl:grid-cols-[42%_1fr] @5xl:gap-[6%]">
      <div className="min-w-0">
        <Link to={"/" + user.username} className="inline-flex max-w-full items-center gap-2.5 align-top text-sm font-medium hover:underline">
          <Artwork item={user} eager small className="size-8 shrink-0 rounded-full" />
          <span className="truncate">{greeting}, {getUserDisplayName(user)}</span>
        </Link>
        <div className="mt-3 flex items-center justify-between gap-2">
          <h1 className={cn("text-[clamp(3.5rem,7.5cqw,6rem)]", styles.detailTitle)}>{t("for_you")}</h1>
          <div className="@md:hidden">{toggle}</div>
        </div>
        <p className="mt-3 max-w-md text-balance text-sm leading-snug text-muted-foreground @3xl:text-base">{copy("header.description")}</p>
      </div>

      <dl aria-label={copy("header.activity_badge")} className="grid grid-cols-4 items-start gap-x-2 @md:gap-x-5">
        {stats.map(key => (
          <div key={key} className="flex min-w-0 flex-col-reverse gap-1">
            <dt className="text-balance text-xs leading-tight text-muted-foreground @lg:text-sm">{copy("stats." + key)}</dt>
            <dd className="text-[clamp(1.5rem,4cqw,4rem)] font-semibold leading-none tracking-[-.055em] text-primary tabular-nums dark:text-ring" title={String(activity[key] ?? 0)}>
              {activity[key] >= 10000 ? compact.format(activity[key]) : format.format(activity[key] || 0)}
            </dd>
          </div>
        ))}
      </dl>
    </header>
  )
}

function sectionsFor(sections, type) {
  if (type === "all") return sections
  return sections.flatMap(section => {
    if (section.category === type) return [section]
    if (section.category !== "all") return []
    const items = section.items.filter(item => item.categories.includes(type))
    return items.length ? [{ ...section, items }] : []
  })
}

export default function PersonalizedHome({ currentUser }) {
  const locale = useLocaleStore(state => state.currentLocale)
  const categories = { all: copy("tabs.all"), music: copy("tabs.music"), podcasts: copy("tabs.podcasts"), events: copy("tabs.events") }
  const { type, chooseType } = useCatalogFilters(categories)
  const [view, chooseView] = useGalleryView("rv-personalized")
  const { data, isPending, refetch } = useQuery({
    queryKey: ["personalized-home", currentUser.id, window.ENV.TENANT_ID, locale],
    queryFn: async ({ signal }) => {
      const response = await get("/home/personalized.json", { responseKind: "json", signal })
      if (!response.ok) throw new Error(copy("state.load_error_message"))
      return response.json
    },
    retry: 1,
  })

  if (isPending) return <GalleryLoading />
  if (!data) return <GalleryError message={copy("state.load_error_message")} retry={() => refetch()} />

  const quick = data.quick_access.filter(item => type === "all" || item.categories.includes(type))
  const sections = sectionsFor(data.sections, type)
  const featured = sections.find(section => section.id === "recommended_playlists")
  const shelves = sections.filter(section => section !== featured)
  const toggle = shelves.length > 0 && <GalleryViewToggle view={view} chooseView={chooseView} />

  return (
    <main className="@container bg-background text-foreground">
      <div className={cn(styles.frame, "pt-7 @3xl:pt-10")}>
        <PersonalHeader user={currentUser} activity={data.stats} toggle={toggle} />
        <div className="mt-6 flex items-center justify-between gap-2 @3xl:mt-8">
          <div className="-ml-1 @max-sm:[&_button]:px-2 @max-sm:[&_button]:text-[13px]">
            <CategoryFilter categories={categories} value={type} onChange={chooseType} includeAll={false} label={t("for_you")} />
          </div>
          <div className="hidden @md:block">{toggle}</div>
        </div>
        {quick.length > 0 && <QuickAccess items={quick} />}
      </div>

      {featured && <RecordSpotlight albums={featured.items} title={featured.title} href={featured.href} subtitle={featured.subtitle} />}
      <div className={styles.frame}>
        {shelves.map(section => (
          <PersonalizedShelf key={type + section.id} section={section} list={view === "list"} />
        ))}
        {!quick.length && !sections.length && (
          <div role="status" className={styles.notice}>
            {copy("state.empty")}
            {type === "all" ? (
              <Button asChild variant="link" className="dark:text-ring"><Link to="/tracks">{t("all_tracks")}</Link></Button>
            ) : (
              <Button variant="link" className="dark:text-ring" onClick={() => chooseType("all")}>{copy("actions.view_all")}</Button>
            )}
          </div>
        )}
      </div>
    </main>
  )
}
