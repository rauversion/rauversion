import React from "react"
import { Link } from "react-router-dom"
import { ArrowLeft, Loader2, RotateCw } from "lucide-react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import I18n from "@/stores/locales"
import Artwork from "../gallery/Artwork"
import * as styles from "../gallery/styles"

export const t = (key, params) => I18n.t("messages." + key, params)
export const title = "text-3xl font-semibold leading-none tracking-[-.05em] lg:text-4xl"
export const detailColumn = "flex min-h-0 min-w-0 flex-1 flex-col md:border-l md:pl-[3.5%]"

export function Portrait({ user, className }) {
  const src = typeof user.avatar_url === "string" ? user.avatar_url : user.avatar_url?.medium || user.avatar_url?.small
  return <Artwork item={{ id: user.id, artwork_url: src }} className={cn("size-12 shrink-0", className)} />
}

export function Back({ always = false }) {
  return (
    <Button asChild size="icon" variant="ghost" className={cn(styles.icon, "-ml-2", !always && "md:hidden")}>
      <Link to="/conversations" aria-label={t("back")}><ArrowLeft /></Link>
    </Button>
  )
}

export function Pending() {
  return <div className={styles.notice} role="status"><Loader2 className="size-4 animate-spin" />{t("loading")}</div>
}

export function Failed({ retry }) {
  return (
    <div className={styles.notice} role="alert">
      {t("load_error")}
      <Button type="button" variant="link" onClick={retry}><RotateCw />{t("retry")}</Button>
    </div>
  )
}

export function dateLabel(timestamp, compact = false) {
  const date = new Date(timestamp)
  const day = new Date()
  if (date.toDateString() === day.toDateString()) return compact ? clock(timestamp) : t("today")
  day.setDate(day.getDate() - 1)
  if (date.toDateString() === day.toDateString()) return t("yesterday")
  return date.toLocaleDateString(I18n.locale, {
    day: "numeric", month: compact ? "short" : "long",
    year: date.getFullYear() === new Date().getFullYear() ? undefined : "numeric",
  })
}

export function clock(timestamp) {
  return new Date(timestamp).toLocaleTimeString(I18n.locale, { hour: "2-digit", minute: "2-digit", hour12: false })
}
