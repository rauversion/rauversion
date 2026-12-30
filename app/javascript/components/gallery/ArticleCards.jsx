import React from "react"
import { Link, useLocation } from "react-router-dom"
import { ArrowUpRight } from "lucide-react"
import { cn } from "@/lib/utils"
import { getUserDisplayName } from "@/utils/userDisplayName"
import I18n from "@/stores/locales"
import Artwork from "./Artwork"
import { t } from "./TrackGallery"
import * as styles from "./styles"

export function sectionName(section) {
  const key = section.section_key
  return I18n.t("menu_main.magazine." + key + ".title", { defaultValue: section.name })
}

export function ArticleInfo({ article, link = false }) {
  const section = article.category
  const date = new Date(article.created_at).toLocaleDateString(I18n.locale, { day: "numeric", month: "short", year: "numeric" })

  return (
    <div className={cn(styles.eyebrow, "gap-x-2 text-muted-foreground")}>
      {section && <span className="font-semibold text-primary dark:text-ring">
        {link ? <Link className="hover:underline" to={"/articles/c/" + section.section_key}>{sectionName(section)}</Link> : sectionName(section)}
      </span>}
      <time dateTime={article.created_at}>{date}</time>
      {article.reading_minutes > 0 && <span>· {t("magazine.minutes", { count: article.reading_minutes })}</span>}
    </div>
  )
}

export function Byline({ author, compact = false }) {
  if (!author?.username) return null
  return (
    <Link to={"/" + author.username} className="relative inline-flex min-w-0 max-w-full items-center gap-2 text-sm font-medium hover:underline">
      <span className={cn("shrink-0 overflow-hidden rounded-full", compact ? "size-6" : "size-8")}>
        <Artwork item={author} small />
      </span>
      <span className="truncate">{getUserDisplayName(author)}</span>
    </Link>
  )
}

function ArticleCard({ article, lead, list, eager, backTo, heading: Heading }) {
  return (
    <article className={cn("relative min-w-0",
      !lead && !list && "flex flex-col",
      lead && "col-span-full grid gap-5 md:grid-cols-[55%_1fr] md:items-center md:gap-[4%]",
      list && "flex items-center gap-4 border-t py-5 last:border-b md:gap-7")}>
      <div className={cn("overflow-hidden rounded-[3px]", list && "w-[28%] max-w-60 shrink-0", !list && !lead && "mb-4")}>
        <Artwork item={article} eager={eager} className={cn("aspect-[16/9]", list && "aspect-square sm:aspect-[16/9]")} />
      </div>
      <div className={cn("min-w-0 flex-1", !lead && !list && "flex flex-col")}>
        <ArticleInfo article={article} />
        <Heading className={cn("mt-2 text-balance font-semibold tracking-[-.045em] [overflow-wrap:anywhere]",
          lead ? "text-[clamp(2.35rem,4.8vw,5rem)] font-bold leading-[.99] tracking-[-.055em]" :
            "text-xl leading-[1.1] sm:text-2xl xl:text-3xl")}>
          <Link to={"/articles/" + article.slug} state={backTo ? { magazine: backTo } : undefined}
            className="group flex items-start gap-3 after:absolute after:inset-0 hover:underline focus-visible:underline">
            <span className={cn("flex-1", !lead && "line-clamp-3")}>{article.title}</span>
            {!lead && <ArrowUpRight className="size-5 shrink-0 text-primary sm:size-6 dark:text-ring" />}
          </Link>
        </Heading>
        {article.teaser && <p className={cn("mt-3 text-muted-foreground [overflow-wrap:anywhere]",
          lead ? "line-clamp-4 text-base lg:mt-5 lg:text-xl" : "line-clamp-2 text-sm md:text-base",
          list && "hidden sm:line-clamp-2")}>{article.teaser}</p>}
        <div className={cn("flex items-center justify-between gap-2 pt-4", !lead && !list && "mt-auto", lead && "lg:pt-7")}>
          <Byline author={article.author} compact={!lead} />
          {lead && <span aria-hidden className="inline-flex shrink-0 items-center gap-1.5 text-sm font-semibold text-primary dark:text-ring">
            {t("magazine.read")} <ArrowUpRight size={19} />
          </span>}
        </div>
      </div>
    </article>
  )
}

export function ArticleCards({ articles, lead = false, list = false, directory = false, heading = "h3" }) {
  const { pathname, search } = useLocation()
  const backTo = directory ? pathname + search : null
  const count = articles.length - Number(lead)
  return (
    <div className={list ? undefined : cn("grid gap-x-[3%] gap-y-9 sm:grid-cols-2 md:gap-y-12", count >= 3 && "lg:grid-cols-3")}>
      {articles.map((article, index) => (
        <ArticleCard key={article.id} heading={heading} article={article} backTo={backTo} eager={directory && index < 3}
          lead={!list && lead && index === 0} list={list} />
      ))}
    </div>
  )
}

export function MagazineShelf({ title, articles, href = "/articles" }) {
  if (!articles?.length) return null
  return (
    <section className={cn(styles.frame, "border-y py-9 md:py-14")}>
      <h2 className={cn(styles.sectionTitle, "mb-6")}>
        <Link className="inline-flex items-center gap-3 hover:text-primary" to={href}>{title} <ArrowUpRight /></Link>
      </h2>
      <ArticleCards articles={articles} />
    </section>
  )
}
