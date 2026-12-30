import React from "react"
import { Link, useLocation } from "react-router-dom"
import { ArrowUpRight } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { useInfiniteScroll } from "@/hooks/useInfiniteScroll"
import { usePageMetadata } from "@/hooks/usePageMetadata"
import { cn } from "@/lib/utils"
import useAuthStore from "@/stores/authStore"
import I18n from "@/stores/locales"
import { CourseArtwork, CourseProgress, courseLabel, coursePrice } from "./CourseInfo"
import SearchField, { CategoryFilter, useCatalogFilters } from "./SearchField"
import { GalleryError, GalleryViewToggle, t, useGalleryView } from "./TrackGallery"
import * as styles from "./styles"

function CourseHeader() {
  return (
    <header className="bg-[#ffafd9] text-black">
      <div className="mx-auto grid max-w-[1600px] grid-cols-[60%_1fr] sm:grid-cols-2">
        <div className="self-center px-[7.5%] py-6 sm:px-[9%] lg:px-[8%] lg:py-[min(2.4vw,40px)] lg:[@media(max-height:800px)]:py-4">
          <h1 className="text-[clamp(2rem,12vw,7.5rem)] font-bold leading-[.95] tracking-[-.065em] sm:text-[min(8.4vw,12svh,7.5rem)]">
            {I18n.t("courses.admin_page.courses")}
          </h1>
          <p className="mt-3 max-w-[26em] text-balance text-sm leading-snug tracking-[-.02em] sm:text-base lg:text-xl xl:text-2xl lg:[@media(max-height:800px)]:mt-2 lg:[@media(max-height:800px)]:text-lg">
            {t("courses.intro")}
          </p>
        </div>
        <div className="relative isolate bg-[#ffb35c]">
          <img src="/images/store/394bbc46-ea3c-4ea3-ac19-c6c1c5038c8a.png" alt=""
            className="absolute inset-0 size-full object-cover mix-blend-multiply" />
        </div>
      </div>
    </header>
  )
}

function CourseCard({ course, list, eager, backTo }) {
  const price = coursePrice(course)
  return (
    <article className={cn("group relative min-w-0", list && "flex items-center gap-3 border-t py-4 last:border-b md:gap-7")}>
      <div className={cn("relative overflow-hidden rounded-[3px]", list ? "w-[24%] max-w-44 shrink-0" : "mb-3.5")}>
        <CourseArtwork course={course} eager={eager}
          className={cn("motion-safe:transition-transform motion-safe:duration-300 group-hover:scale-[1.035]",
            list ? "max-sm:aspect-square" : "lg:[@media(max-height:800px)]:max-h-[max(180px,29svh)]")} />
        {!list && course.progress == null &&
          <span className="absolute bottom-3 left-3 bg-background px-3 py-1.5 font-bold tracking-tight text-primary tabular-nums dark:text-ring">{price}</span>}
      </div>
      <div className="min-w-0 flex-1">
        <div className={cn(styles.eyebrow, "gap-x-2 text-muted-foreground")}>
          {course.category && <span className="text-primary dark:text-ring">{courseLabel(course.category)}</span>}
          {course.level && <span>{courseLabel(course.level)}</span>}
        </div>
        <h2 className="mt-1 flex items-start justify-between gap-2">
          <Link to={"/courses/" + course.slug} state={{ courses: backTo }}
            className={cn("font-semibold leading-[1.1] tracking-[-.045em] after:absolute after:inset-0 group-hover:underline [overflow-wrap:anywhere]",
              list ? "text-xl md:text-2xl" : "text-2xl xl:text-[1.75rem]")}>
            {course.title}
          </Link>
          {!list && <ArrowUpRight className="mt-1 size-5 shrink-0 text-primary dark:text-ring" />}
        </h2>
        <p className={cn(styles.artist, "mt-1")}>{course.instructor?.trim() || course.author}</p>
        <div className={cn("flex flex-wrap items-center gap-x-3 text-sm", list ? "mt-1" : "mt-3 border-t pt-2.5")}>
          <span>{t("courses.lessons", { count: course.lesson_count })}</span>
          {course.duration && <span className="text-muted-foreground">{course.duration}</span>}
          {list && course.progress == null && <span className="font-semibold text-primary sm:hidden dark:text-ring">{price}</span>}
        </div>
        {course.progress != null && <div className="mt-2 max-w-md"><CourseProgress percent={course.progress} /></div>}
      </div>
      {list && course.progress == null && <span className="hidden text-lg font-semibold tracking-tight text-primary sm:block dark:text-ring">{price}</span>}
      {list && <ArrowUpRight className="hidden size-5 text-primary sm:block dark:text-ring" />}
    </article>
  )
}

export default function CourseDirectory() {
  const userId = useAuthStore(state => state.currentUser?.id)
  return <Catalog key={userId} signedIn={Boolean(userId)} />
}

function Catalog({ signedIn }) {
  const filters = signedIn ? { in_progress: I18n.t("courses.index.in_progress"), completed: t("courses.completed") } : {}
  const { query, type, chooseType, changeQuery } = useCatalogFilters(filters)
  const { pathname, search } = useLocation()
  const [view, chooseView] = useGalleryView("rv-courses")
  const path = "/courses.json?" + new URLSearchParams({ catalog: true, term: query, status: type })
  const { items, loading, data, hasMore, lastElementRef, refresh } = useInfiniteScroll(path)
  usePageMetadata(data?.seo)
  const list = view === "list"
  const count = data?.metadata.total_count
  const empty = query || type === "all" ? "empty" : type === "completed" ? "empty_completed" : "empty_progress"

  return (
    <main>
      <CourseHeader />
      <div className={cn(styles.frame, "pb-8")}>
        <div className="flex flex-wrap items-center justify-between gap-3 py-5 md:py-6 lg:[@media(max-height:800px)]:py-3">
          {signedIn ? (
            <CategoryFilter categories={filters} value={type} onChange={chooseType} label={I18n.t("courses.admin_page.courses")} />
          ) : (
            <h2 className="text-2xl font-semibold tracking-[-.045em] md:text-3xl">
              {query ? t("courses.results") : I18n.t("courses.index.all_courses")}
              {count != null && <sup className="ml-1.5 text-sm font-semibold text-primary dark:text-ring">({String(count).padStart(2, "0")})</sup>}
            </h2>
          )}
          <div className="flex w-full items-center justify-between gap-5 sm:ml-auto sm:w-auto">
            <SearchField compact label={t("courses.search")} query={query} onSearch={changeQuery} />
            <GalleryViewToggle view={view} chooseView={chooseView} />
          </div>
        </div>
        <div className={list ? undefined : "grid gap-x-[2%] gap-y-9 sm:grid-cols-2 lg:grid-cols-3"}>
          {items.map((course, index) => <CourseCard key={course.id} course={course} list={list} eager={index < 3} backTo={pathname + search} />)}
          {loading && !items.length && [1, 2, 3].map(id => <Skeleton key={id} className={list ? "mb-4 h-28" : "aspect-video"} />)}
        </div>
        {hasMore && items.length > 0 && <div ref={lastElementRef} className="h-px" />}
        {loading && <div className={styles.notice} role="status">{t("courses.loading")}</div>}
        {!loading && !data && <GalleryError retry={refresh} message={t("courses.failed")} />}
        {!loading && data && !items.length && <div className={styles.notice} role="status">
          {t("courses." + empty)}
          {search && <Button asChild variant="link" className="dark:text-ring"><Link to="/courses">{t("clear_filters")}</Link></Button>}
        </div>}
      </div>
    </main>
  )
}
