import React, { useEffect, useRef } from "react"
import { Link, useParams, useSearchParams } from "react-router-dom"
import { useQuery } from "@tanstack/react-query"
import { get } from "@rails/request.js"
import { ArrowUpRight, ChartNoAxesColumn } from "lucide-react"
import Chart from "chart.js/auto"
import { Skeleton } from "@/components/ui/skeleton"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { cn } from "@/lib/utils"
import useAuthStore from "@/stores/authStore"
import { useThemeStore } from "@/stores/theme"
import I18n from "@/stores/locales"
import { getUserDisplayName } from "@/utils/userDisplayName"
import Artwork from "../gallery/Artwork"
import { GalleryError } from "../gallery/TrackGallery"
import * as styles from "../gallery/styles"

const t = key => I18n.t("insights." + key)
const periods = ["30d", "6m", "12m"]
const metrics = ["plays", "listeners", "tracks", "countries"]
const number = count => count.toLocaleString(I18n.locale)

function PlaysChart({ series, period }) {
  const canvas = useRef(null)
  const dark = useThemeStore(state => state.isDarkMode)
  const locale = I18n.locale

  useEffect(() => {
    const daily = period === "30d"
    const tick = new Intl.DateTimeFormat(locale, { month: "short", day: daily ? "numeric" : undefined })
    const full = new Intl.DateTimeFormat(locale, { month: "long", year: "numeric", day: daily ? "numeric" : undefined })
    // These are calendar dates, not instants in UTC.
    const dates = series.map(item => new Date(item.day.slice(0, 10) + "T00:00:00"))
    const color = dark ? "#aaaab1" : "#67676d"
    const font = { family: "ui-monospace, monospace", size: 11 }
    const chart = new Chart(canvas.current, {
      type: "bar",
      data: {
        labels: dates.map(date => tick.format(date)),
        datasets: [{
          label: t("plays"),
          data: series.map(item => item.count),
          backgroundColor: getComputedStyle(canvas.current).color,
          hoverBackgroundColor: dark ? "#fafafa" : "#111113",
          barPercentage: 0.93,
          categoryPercentage: 0.88,
          borderRadius: 2,
        }],
      },
      options: {
        locale,
        responsive: true,
        maintainAspectRatio: false,
        animation: false,
        interaction: { intersect: false, mode: "index" },
        plugins: {
          legend: { display: false },
          tooltip: {
            displayColors: false, padding: 12, cornerRadius: 3,
            callbacks: { title: items => full.format(dates[items[0].dataIndex]) },
          },
        },
        scales: {
          x: {
            grid: { display: false }, border: { display: false },
            ticks: { color, font, padding: 8, autoSkipPadding: 12, maxRotation: 0 },
          },
          y: {
            beginAtZero: true, border: { display: false },
            grid: { color: dark ? "#ffffff21" : "#00000015", drawTicks: false },
            ticks: { color, font, padding: 10, precision: 0, maxTicksLimit: 5 },
          },
        },
      },
    })
    return () => chart.destroy()
  }, [series, period, dark, locale])

  return (
    <div className="relative mt-6 h-[clamp(13rem,30vh,21rem)]">
      <canvas ref={canvas} className="text-primary" role="img" aria-label={t("plays") + " · " + t(period)}>
        {series.map(item => <p key={item.day}>{item.day} · {number(item.count)}</p>)}
      </canvas>
    </div>
  )
}

function locationName(country) {
  if (!/^[a-z]{2}$/i.test(country)) return country
  return new Intl.DisplayNames(I18n.locale, { type: "region" }).of(country.toUpperCase())
}

function Ranking({ type, items }) {
  const tracks = type === "tracks"
  const countries = type === "countries"
  return (
    <section className="min-w-0">
      <h2 className="mb-6 text-2xl font-semibold tracking-[-.05em] xl:text-[1.75rem]">{t("top_" + type)}</h2>
      {!items.length ? <p className="text-sm text-muted-foreground">{t("empty_" + type)}</p> :
        <ol className="space-y-5">
          {items.map((item, index) => {
            const name = countries ? locationName(item.country) : tracks ? item.title : getUserDisplayName(item)
            const content = (
              <>
                <span className={cn(styles.mono, "text-muted-foreground")}>{String(index + 1).padStart(2, "0")}</span>
                {countries ? (
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium tracking-tight">{name}</p>
                    <div className="mt-1 h-1.5 bg-muted">
                      <div className="h-full bg-primary" style={{ width: (item.count / items[0].count) * 100 + "%" }} />
                    </div>
                  </div>
                ) : (
                  <>
                    <Artwork item={item} small className={cn("size-11 shrink-0", !tracks && "rounded-full")} />
                    <span className="min-w-0 flex-1 truncate font-semibold tracking-tight group-hover:underline" title={name}>{name}</span>
                  </>
                )}
                <span className="text-sm font-medium tabular-nums">{number(item.count)}<span className="sr-only"> {t("plays")}</span></span>
              </>
            )
            return (
              <li key={item.id || item.country}>
                {countries ? <div className="flex h-11 items-center gap-3">{content}</div> :
                  <Link className="group flex items-center gap-3" to={tracks ? "/tracks/" + item.slug : "/" + item.username}>{content}</Link>}
              </li>
            )
          })}
        </ol>}
    </section>
  )
}

export default function Insights() {
  const { username } = useParams()
  const user = useAuthStore(state => state.currentUser)
  const [params, setParams] = useSearchParams()
  const period = periods.includes(params.get("period")) ? params.get("period") : "12m"
  const title = I18n.t("gallery.navigation.insights")
  const Heading = username ? "h2" : "h1"
  const Container = username ? "section" : "main"
  useEffect(() => {
    if (username) return
    const previous = document.title
    document.title = [title, window.ENV.APP_NAME].filter(Boolean).join(" | ")
    return () => { document.title = previous }
  }, [username, title])

  const { data, isPending, refetch } = useQuery({
    queryKey: ["insights", window.ENV.TENANT_ID, user.id, username, period],
    retry: 1,
    queryFn: async ({ signal }) => {
      const response = await get((username ? "/" + username : "") + "/insights.json", {
        query: { period }, responseKind: "json", signal,
      })
      if (!response.ok) throw new Error("Could not load insights")
      return response.json
    },
  })

  function changePeriod(value) {
    if (!value) return
    const next = new URLSearchParams(params)
    next.set("period", value)
    setParams(next, { replace: true, preventScrollReset: true })
  }

  return (
    <Container className={cn(styles.frame, "py-8 md:py-10")}>
      <header className="mb-9 flex flex-wrap items-center justify-between gap-5 md:mb-12">
        <Heading className={cn(username ? styles.sectionTitle : "text-[clamp(2.7rem,6.5vw,6.5rem)]", styles.detailTitle)}>{title}</Heading>
        {!username && <Link className="flex min-w-0 items-center gap-2 text-sm font-medium tracking-tight hover:underline" to={"/" + user.username}>
          <Artwork item={user} small className="size-8 shrink-0" />
          <span className="truncate">@{user.username}</span><ArrowUpRight className="size-4 shrink-0" />
        </Link>}
      </header>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className={styles.eyebrow}><span className="size-2 rounded-full bg-primary" />{t("activity")}</span>
        <ToggleGroup type="single" value={period} onValueChange={changePeriod} aria-label={t("period")}>
          {periods.map(value => <ToggleGroupItem key={value} value={value}
            className="rounded-full px-3 tracking-tight data-[state=on]:bg-foreground data-[state=on]:text-background sm:px-4">
            {t(value)}
          </ToggleGroupItem>)}
        </ToggleGroup>
      </div>
      {isPending ? (
        <div role="status" aria-label={I18n.t("gallery.loading")} className="mt-7 space-y-8">
          <Skeleton className="h-24" /><Skeleton className="h-64" />
        </div>
      ) : !data ? <GalleryError retry={refetch} /> : (
        <>
          <dl className="mt-6 grid grid-cols-2 gap-x-5 gap-y-6 sm:grid-cols-4">
            {metrics.map(metric => (
              <div key={metric} className="flex min-w-0 flex-col-reverse justify-end gap-1.5">
                <dt className="text-sm tracking-tight text-muted-foreground md:text-base">{t(metric)}</dt>
                <dd className={cn("text-[clamp(2rem,4.2vw,4.5rem)] font-semibold leading-none tracking-[-.06em] tabular-nums [overflow-wrap:anywhere]",
                  metric === "plays" && "text-primary dark:text-ring")}>{number(data.stats[metric])}</dd>
              </div>
            ))}
          </dl>
          {data.stats.plays ? (
            <>
              <PlaysChart series={data.chart_data} period={period} />
              <div className="mt-10 grid gap-x-[5%] gap-y-12 border-t pt-8 md:grid-cols-2 xl:grid-cols-3">
                {["tracks", "listeners", "countries"].map(type => <Ranking key={type} type={type} items={data["top_" + type]} />)}
              </div>
            </>
          ) : (
            <div className="mt-10 flex min-h-64 flex-col items-center justify-center gap-4 rounded-[3px] bg-muted px-6 text-center" role="status">
              <ChartNoAxesColumn className="size-11 text-primary dark:text-ring" />
              <p className="max-w-[24ch] text-balance text-2xl font-semibold leading-tight tracking-[-.045em]">{t("empty")}</p>
            </div>
          )}
        </>
      )}
    </Container>
  )
}
