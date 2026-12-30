import React, { useState } from "react"
import { Link, Navigate, useLocation, useParams } from "react-router-dom"
import { useQuery } from "@tanstack/react-query"
import { get } from "@rails/request.js"
import { ArrowLeft, ArrowUpRight, Expand, Pencil } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Skeleton } from "@/components/ui/skeleton"
import { usePageMetadata } from "@/hooks/usePageMetadata"
import { cn } from "@/lib/utils"
import useAuthStore from "@/stores/authStore"
import I18n from "@/stores/locales"
import { getUserDisplayName } from "@/utils/userDisplayName"
import { Byline } from "./ArticleCards"
import Artwork from "./Artwork"
import ProductCards, { categoryLabel, productSection, sectionLabel } from "./ProductCards"
import ProductInfo from "./ProductInfo"
import { ShareButton } from "./RecordDetail"
import { GalleryError, TrackItems, t } from "./TrackGallery"
import * as styles from "./styles"

function Photos({ product }) {
  const [index, setIndex] = useState(0)
  const photos = product.photos
  const current = photos[index]
  const size = "aspect-[4/3] max-h-[32svh] w-full md:aspect-square md:max-h-[min(64svh,680px)]"
  if (!current) return <Artwork item={product} className={size} />

  return (
    <div className="min-w-0 lg:flex lg:flex-row-reverse lg:gap-3">
      <Dialog>
        <DialogTrigger asChild>
          <button type="button" className="group relative block w-full min-w-0 cursor-zoom-in" aria-label={t("store.zoom")}>
            <Artwork item={{ id: product.id, artwork_url: current.url }} className={cn(size, "object-contain")} eager />
            <span className="absolute bottom-3 right-3 grid size-10 place-items-center rounded-full bg-background text-foreground group-hover:bg-primary group-hover:text-primary-foreground">
              <Expand size={18} />
            </span>
          </button>
        </DialogTrigger>
        <DialogContent className="w-fit max-w-[95vw] overflow-hidden border-none p-0 [&>button]:rounded-full [&>button]:bg-background [&>button]:p-2 [&>button]:opacity-100" aria-describedby={undefined}>
          <DialogTitle className="sr-only">{product.title}</DialogTitle>
          <img alt={product.title} src={current.original} className="max-h-[90svh] max-w-[95vw] object-contain" />
        </DialogContent>
      </Dialog>
      {photos.length > 1 && <div className="mt-2 flex gap-2 overflow-x-auto p-1 lg:mt-0 lg:max-h-[min(64svh,680px)] lg:shrink-0 lg:flex-col lg:overflow-y-auto">
        {photos.map((photo, i) => (
          <button key={photo.id} type="button" aria-pressed={index === i} aria-label={t("store.photo", { number: i + 1 })}
            className={cn("size-12 shrink-0 rounded-[3px] sm:size-16", index === i && "ring-2 ring-primary ring-offset-2 ring-offset-background")}
            onClick={() => setIndex(i)}>
            <Artwork item={{ id: product.id, artwork_url: photo.thumbnail }} />
          </button>
        ))}
      </div>}
    </div>
  )
}

function Product({ product, backTo, related, owner }) {
  const section = productSection(product)
  const category = categoryLabel(section, product.category)
  const label = sectionLabel(section)
  const directory = section === "all" ? "/store" : "/store/" + section
  const seller = "/" + product.user.username + "/products"
  return (
    <main className={cn(styles.frame, "pb-10 pt-1 md:pt-6")}>
      <div className="mb-2 flex items-center gap-2 md:mb-6">
        <Link to={backTo} className="mr-auto inline-flex items-center gap-2 text-sm font-medium hover:underline">
          <ArrowLeft size={16} />{I18n.t(backTo.startsWith("/store") ? "menu.store" : "products.index.products")}
        </Link>
        {owner && <Button asChild variant="outline" className="rounded-full shadow-none">
          <Link to={product.path + "/edit"}><Pencil />{I18n.t("products.show.edit_product")}</Link>
        </Button>}
        <ShareButton url={product.path} title={product.title} />
      </div>
      <div className="grid items-start gap-4 md:grid-cols-[50%_minmax(0,1fr)] md:gap-[5%]">
        <Photos product={product} />
        <section className="min-w-0 md:max-w-2xl md:pt-2">
          <div className={cn(styles.eyebrow, "text-muted-foreground")}>
            <Link to={directory} className="font-semibold text-primary hover:underline dark:text-ring">{label}</Link>
            {category !== label && <Link className="hover:underline" to={directory + "?subcategory=" + encodeURIComponent(product.category)}>{category}</Link>}
          </div>
          <h1 className={cn(styles.detailTitle, "mb-2 mt-1 leading-[1.02]! md:my-5",
            product.title.length > 36 ? "text-[clamp(2rem,3.6vw,4rem)]" : "text-[clamp(2.35rem,5.6vw,6rem)]")}>{product.title}</h1>
          <Byline author={product.user} />
          <ProductInfo product={product} />
        </section>
      </div>
      {product.album && <section className="mt-10 md:mt-16">
        <h2 className={cn(styles.sectionTitle, "mb-6")}>
          <Link to={product.album.url} className="inline-flex items-center gap-3 hover:text-primary">{product.album.title}<ArrowUpRight /></Link>
        </h2>
        <TrackItems tracks={product.album.tracks} view="list" />
      </section>}
      {related.length > 0 && <section className="mt-10 border-t pt-8 md:mt-16 md:pt-10">
        <h2 className={cn(styles.sectionTitle, "mb-6")}>
          <Link to={seller} className="inline-flex items-center gap-3 hover:text-primary [overflow-wrap:anywhere]">
            {t("store.more", { seller: getUserDisplayName(product.user) })}<ArrowUpRight className="shrink-0" />
          </Link>
        </h2>
        <ProductCards products={related} backTo={backTo} />
      </section>}
    </main>
  )
}

export default function ProductDetail() {
  const { username, slug } = useParams()
  const { state } = useLocation()
  const userId = useAuthStore(state => state.currentUser?.id)
  const backTo = state?.store || "/store"
  const { data, isPending, isError, refetch } = useQuery({
    queryKey: ["product", window.ENV.TENANT_ID, I18n.locale, username, slug, userId],
    queryFn: async ({ signal }) => {
      const path = (username ? "/" + encodeURIComponent(username) : "") + "/products/" + encodeURIComponent(slug)
      const response = await get(path + ".json?catalog=true", { responseKind: "json", signal })
      if (response.statusCode === 404) return null
      if (!response.ok) throw new Error("Unable to load product")
      return response.json
    },
    retry: false,
  })
  usePageMetadata(data?.seo)

  if (isPending) return (
    <div role="status" aria-label={t("store.loading")} className={cn(styles.frame, "grid gap-6 py-10 md:grid-cols-2")}>
      <Skeleton className="aspect-[4/3]" /><Skeleton className="h-44" />
    </div>
  )
  if (isError) return <GalleryError retry={() => refetch()} message={t("store.failed")} />
  if (!data?.product) return (
    <main className={styles.notice}>
      <h1>{t("store.unavailable")}</h1>
      <Button asChild variant="link"><Link to={backTo}>{I18n.t("menu.store")}</Link></Button>
    </main>
  )
  if (data.product.type === "Products::CourseProduct") return <Navigate to={"/courses/" + slug} replace />

  return <Product key={data.product.id} {...data} backTo={backTo} owner={userId === data.product.user.id} />
}
