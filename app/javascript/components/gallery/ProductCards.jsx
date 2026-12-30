import React from "react"
import { Link } from "react-router-dom"
import { ArrowUpRight } from "lucide-react"
import { cn } from "@/lib/utils"
import I18n from "@/stores/locales"
import { getUserDisplayName } from "@/utils/userDisplayName"
import Artwork from "./Artwork"
import { t } from "./TrackGallery"
import * as styles from "./styles"

const sections = {
  "Products::MusicProduct": "music",
  "Products::GearProduct": "gear",
  "Products::MerchProduct": "merch",
  "Products::AccessoryProduct": "accessories",
  "Products::ServiceProduct": "services",
}

export function productSection(product) {
  if (product.type === "Products::ServiceProduct" && product.service_kind === "performance") return "performers"
  return sections[product.type] || "all"
}

export function sectionLabel(section) {
  if (section === "all") return I18n.t("menu.store")
  if (["classes", "feedback"].includes(section)) return I18n.t("products.service.categories." + section)
  return I18n.t("store.filters." + section + ".title")
}

export function categoryLabel(section, category) {
  if (!category || category === "merch" || category === "accessories") return sectionLabel(section)
  const prefix = {
    music: "music.formats", gear: "gear.categories", merch: "merch.categories", accessories: "accessory.categories",
  }[section] || "service.categories"
  return I18n.t("products." + prefix + "." + category.replaceAll("-", "_"), {
    defaultValue: category.replace(/[_-]/g, " "),
  })
}

export function unavailable(product) {
  if (product.status !== "active") return t("store.inactive")
  if (product.type !== "Products::ServiceProduct" && !(product.stock_quantity > 0)) return I18n.t("products.stock.out_of_stock")
}

export default function ProductCards({ products, list, backTo, heading: Heading = "h3", shelf = false, eager = true }) {
  return (
    <div className={list ? undefined : cn(styles.grid, "sm:grid-cols-3 lg:grid-cols-4",
      shelf && "sm:gap-x-5 lg:grid-cols-3", shelf && products.length <= 2 && "sm:grid-cols-2 lg:grid-cols-2",
      shelf && products.length > 2 && "max-sm:flex max-sm:snap-x max-sm:overflow-x-auto max-sm:[&>article]:w-[41%] max-sm:[&>article]:shrink-0 max-sm:[&>article]:snap-start")}>
      {products.map((product, index) => {
        const category = categoryLabel(productSection(product), product.category)
        const status = unavailable(product)
        return (
          <article key={product.id} className={cn("group relative min-w-0",
            list && "flex items-center gap-3 border-t py-3.5 last:border-b md:gap-7")}>
            <div className={cn("relative overflow-hidden rounded-[3px]", list ? "size-16 shrink-0 md:size-24" : "mb-3")}>
              <Artwork item={product} eager={eager && index < 4} className="motion-safe:transition-transform motion-safe:duration-300 group-hover:scale-[1.035]" />
              {!list && product.formatted_price && (
                <span className="absolute bottom-2 left-2 bg-background px-2 py-1 text-sm font-bold tracking-tight text-primary tabular-nums md:bottom-3 md:left-3 md:px-3 md:py-1.5 md:text-base dark:text-ring">
                  {product.formatted_price}
                </span>
              )}
            </div>
            <div className={cn("min-w-0", list && "flex-1")}>
              <div className={cn(styles.eyebrow, "mb-1 gap-x-2 text-muted-foreground")}>
                <span className="truncate">{category}</span>
                {status && <span className="font-bold text-foreground">{status}</span>}
              </div>
              <Heading className="flex items-start gap-2">
                <Link to={product.path} state={{ store: backTo }} title={product.title}
                  className={cn(styles.title, "flex-1 after:absolute after:inset-0 group-hover:underline focus-visible:underline", list && "md:text-2xl")}>
                  {product.title}
                </Link>
                {!list && <ArrowUpRight className="size-4 shrink-0 text-primary md:size-5 dark:text-ring" />}
              </Heading>
              <Link to={"/" + product.user.username + "/products"} className={cn(styles.artist, "relative mt-0.5 w-fit max-w-full hover:underline")}>
                {getUserDisplayName(product.user)}
              </Link>
            </div>
            {list && <span className="max-w-[30%] text-right text-sm font-semibold tracking-tight text-primary tabular-nums md:text-lg dark:text-ring">
              {product.formatted_price}
            </span>}
            {list && <ArrowUpRight className="hidden size-5 text-primary sm:block dark:text-ring" />}
          </article>
        )
      })}
    </div>
  )
}
