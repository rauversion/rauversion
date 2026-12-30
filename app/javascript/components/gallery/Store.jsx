import React from "react"
import { Link, Navigate, useLocation, useNavigate, useParams, useSearchParams } from "react-router-dom"
import { ChevronDown, Plus } from "lucide-react"
import { Button } from "@/components/ui/button"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Skeleton } from "@/components/ui/skeleton"
import { useInfiniteScroll } from "@/hooks/useInfiniteScroll"
import { usePageMetadata } from "@/hooks/usePageMetadata"
import { cn } from "@/lib/utils"
import useAuthStore from "@/stores/authStore"
import I18n from "@/stores/locales"
import ProductCards, { categoryLabel, sectionLabel } from "./ProductCards"
import StoreHome from "./StoreHome"
import SearchField, { CategoryFilter } from "./SearchField"
import { GalleryHeading, GalleryError, t, useGalleryView } from "./TrackGallery"
import * as styles from "./styles"

const sections = ["music", "gear", "merch", "accessories", "services", "performers"]
const services = ["services", "performers", "classes", "feedback"]
const pathFor = type => type === "all" ? "/store" : "/store/" + type

function FilterMenu({ label, value, options, onChange }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant={value ? "secondary" : "outline"} size="sm" className="max-w-full rounded-full shadow-none">
          <span className="truncate">{value ? options.find(item => item.id === value)?.label || label : label}</span><ChevronDown />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start">
        {options.map(item => (
          <DropdownMenuItem key={item.id} onSelect={() => onChange(item.id)}
            className={cn("justify-between gap-6", item.id === value && "font-bold text-primary dark:text-ring")}>
            {item.label}
            {item.count != null && <span className={styles.mono}>{item.count}</span>}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

function StoreFilters({ home, type, query, category, delivery, counts }) {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const tabs = Object.fromEntries(sections.map(key => [key, sectionLabel(key)]))
  const isService = services.includes(type)
  const nested = ["classes", "feedback"].includes(type)
  const options = Object.entries(counts || {}).filter(([id]) => id && id !== "all").map(([id, count]) => ({
    id, count, label: categoryLabel(type, id),
  }))
  const all = { id: "", label: I18n.t("profile.all") }

  function chooseSection(section) {
    if (section === "home") return navigate("/store")
    const next = new URLSearchParams()
    if (query) next.set("q", query)
    if (section === "all") next.set("view", "all")
    navigate({ pathname: pathFor(section), search: next.toString() })
  }

  function update(name, value) {
    const next = new URLSearchParams(params)
    if (name === "subcategory") next.delete("category")
    if (value) next.set(name, value)
    else next.delete(name)
    navigate({ search: next.toString() }, { replace: name === "q" })
  }

  return (
    <div className={cn("space-y-4", home ? cn(styles.frame, "py-3 md:py-4") :
      "mb-6 lg:[@media(max-height:760px)]:mb-4 lg:[@media(max-height:760px)]:space-y-2")}>
      <div className="flex flex-col-reverse justify-between gap-2 lg:flex-row lg:items-center lg:max-xl:[&_[role=radio]]:px-2.5">
        <CategoryFilter includeAll={false} categories={{ home: t("store.home"), all: all.label, ...tabs }}
          value={home ? "home" : nested ? "services" : type}
          label={I18n.t("menu.store")} onChange={chooseSection} />
        <div className="shrink-0">
          <SearchField compact label={t("store.search")} query={query} onSearch={term => update("q", term)} />
        </div>
      </div>
      {type !== "all" && (isService || category || options.length > 0) && <div className="flex flex-wrap gap-2">
        {(category || options.length > 0) && <FilterMenu label={t("store.category")} value={category}
          options={[{ ...all, count: counts?.all }, ...options]} onChange={value => update("subcategory", value)} />}
        {isService && <FilterMenu label={t("store.delivery")} value={delivery}
          options={[all, ...["online", "in_person", "hybrid"].map(id => ({ id, label: I18n.t("products.service.delivery_methods." + id) }))]}
          onChange={value => update("delivery", value)} />}
        {(category || delivery || nested || params.has("kind")) &&
          <Button asChild size="sm" variant="link" className="dark:text-ring"><Link to={nested ? "/store/services" : pathFor(type)}>{t("clear_filters")}</Link></Button>}
      </div>}
    </div>
  )
}

export default function Store({ profile = false }) {
  const { username, type = "all" } = useParams()
  const { pathname, search } = useLocation()
  const [params] = useSearchParams()
  const query = params.get("q")?.trim() || ""
  const category = params.get("category") || params.get("subcategory") || ""
  const delivery = params.get("delivery") === "both" ? "hybrid" : params.get("delivery") || ""
  const home = !profile && type === "all" && params.get("view") !== "all" && !query && !category
  const filters = new URLSearchParams({ catalog: true, term: query, category, delivery, kind: params.get("kind") || "" })
  const path = profile ? "/" + username + "/products.json?catalog=true" :
    home ? "/store.json?showcase=true" : pathFor(type) + ".json?" + filters
  const valid = type === "all" || sections.includes(type) || services.includes(type)
  const { items, data, loading, refresh, hasMore, lastElementRef } = useInfiniteScroll(path, { enabled: valid })
  const [view, chooseView] = useGalleryView("rv-store")
  const user = useAuthStore(state => state.currentUser)
  const Container = profile ? "section" : "main"
  usePageMetadata(data?.seo)

  if (!valid) return <Navigate to="/store" replace />

  return (
    <Container className={home ? undefined : cn(styles.frame, "py-8 md:py-10 lg:[@media(max-height:760px)]:pt-5")}>
      {!home && <GalleryHeading title={I18n.t(profile ? "products.index.products" : "menu.store")} count={data?.metadata.total_count}
        heading={profile ? "h2" : "h1"} view={view} chooseView={chooseView} />}
      {profile && user?.can_sell_products && user.username === username && (
        <Button asChild className={cn(styles.pill, "mb-6")}><Link to="new"><Plus />{I18n.t("products.index.add_new_product")}</Link></Button>
      )}
      {!profile && <StoreFilters home={home} type={type} query={query} category={category} delivery={delivery} counts={data?.metadata.category_counts} />}
      {home && <StoreHome products={items} />}
      {!home && loading && !items.length && <div className={view === "grid" ? styles.grid : "space-y-3"}>
        {[1, 2, 3, 4].map(id => <Skeleton key={id} className={view === "grid" ? "aspect-square" : "h-20"} />)}
      </div>}
      {!home && <ProductCards products={items} list={view === "list"} backTo={pathname + search} heading={profile ? "h3" : "h2"} />}
      {!home && hasMore && items.length > 0 && <div ref={lastElementRef} className="h-px" />}
      {loading && <div className={styles.notice} role="status">{t("store.loading")}</div>}
      {!loading && !data && <GalleryError retry={refresh} message={t("store.failed")} />}
      {!loading && data && !items.length && <div className={styles.notice} role="status">
        {t("store.empty")}
        {!profile && (search || type !== "all") && <Button asChild variant="link" className="dark:text-ring"><Link to="/store">{t("clear_filters")}</Link></Button>}
      </div>}
    </Container>
  )
}
