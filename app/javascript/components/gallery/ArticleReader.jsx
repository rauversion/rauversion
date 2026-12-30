import React from "react"
import { Link, useLocation, useParams } from "react-router-dom"
import { useQuery } from "@tanstack/react-query"
import { get } from "@rails/request.js"
import { ArrowLeft } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { usePageMetadata } from "@/hooks/usePageMetadata"
import { cn } from "@/lib/utils"
import I18n from "@/stores/locales"
import ArticleBody from "./ArticleBody"
import { ArticleInfo, Byline, MagazineShelf } from "./ArticleCards"
import Artwork from "./Artwork"
import { ShareButton } from "./RecordDetail"
import { GalleryError, t } from "./TrackGallery"
import * as styles from "./styles"

function Story({ article, preview, backTo }) {
  const long = article.title?.length > 55
  const tags = [...new Set(article.tags?.filter(Boolean))]
  return (
    <article>
      <header className={cn(styles.frame, "py-6 md:py-9")}>
        <div className="mb-5 flex items-center justify-between gap-2 md:mb-8">
          <Link to={backTo} className="inline-flex items-center gap-2 text-sm font-medium hover:underline">
            <ArrowLeft size={16} />{backTo.startsWith("/articles") ? I18n.t("menu.magazine") : I18n.t("profile.articles")}
          </Link>
          {preview ? <Badge>{t("magazine.preview")}</Badge> :
            <ShareButton url={"/articles/" + article.slug} title={article.title} description={article.excerpt} />}
        </div>
        <div className="grid items-center gap-6 md:grid-cols-[1fr_48%] md:gap-[4%]">
          <div className="min-w-0">
            <ArticleInfo article={article} link />
            <h1 className={cn(styles.detailTitle, "my-4 md:my-6",
              long ? "text-[clamp(2rem,3.7vw,4rem)]" : "text-[clamp(2.75rem,6.5vw,7rem)]")}>
              {article.title}
            </h1>
            {article.excerpt?.trim() && <p className="mb-6 max-w-prose text-lg leading-snug tracking-tight text-muted-foreground [overflow-wrap:anywhere] lg:text-2xl">{article.excerpt}</p>}
            <Byline author={article.author} />
          </div>
          <Artwork item={article} eager className="aspect-[16/9] md:aspect-[3/2]" />
        </div>
      </header>
      {article.body?.content?.length > 0 && <ArticleBody article={article} />}
      {tags.length > 0 && (
        <nav className="mx-auto mb-10 flex max-w-[46rem] flex-wrap gap-2 px-5 md:px-0" aria-label={t("magazine.tags")}>
          {tags.map(tag => (
            <Button key={tag} asChild variant="outline" className="max-w-full rounded-full shadow-none">
              <Link to={"/articles?tag=" + encodeURIComponent(tag)}><span className="truncate">#{tag}</span></Link>
            </Button>
          ))}
        </nav>
      )}
    </article>
  )
}

export default function ArticleReader({ preview = false }) {
  const { slug } = useParams()
  const { state } = useLocation()
  const backTo = state?.magazine || "/articles"
  const { data, isPending, isError, refetch } = useQuery({
    queryKey: ["article", window.ENV.TENANT_ID, I18n.locale, slug, preview],
    queryFn: async ({ signal }) => {
      const url = "/articles/" + slug + (preview ? "/preview" : "") + ".json?catalog=true"
      const response = await get(url, { responseKind: "json", signal })
      if (response.statusCode === 404) return null
      if (!response.ok) throw new Error("Unable to load article")
      return response.json
    },
    retry: false,
    gcTime: preview ? 0 : undefined,
  })
  usePageMetadata(data?.seo)

  if (isPending) return (
    <div role="status" aria-label={I18n.t("articles.loading")} className={cn(styles.frame, "grid gap-8 py-12 md:grid-cols-2")}>
      <Skeleton className="my-auto h-36" />
      <Skeleton className="aspect-[3/2]" />
    </div>
  )
  if (isError) return <GalleryError retry={() => refetch()} />
  if (!data) return (
    <main className={styles.notice}>
      <h1>{t("magazine.unavailable")}</h1>
      <Button asChild variant="link"><Link to={backTo}>{I18n.t("menu.magazine")}</Link></Button>
    </main>
  )

  return (
    <main>
      <Story key={data.id} article={data} preview={preview} backTo={backTo} />
      {!preview && <MagazineShelf title={t("magazine.more")} articles={data.related} />}
    </main>
  )
}
