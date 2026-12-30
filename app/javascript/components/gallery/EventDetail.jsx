import React from "react"
import { Link, useLocation } from "react-router-dom"
import { ArrowLeft, ArrowUpRight, CalendarDays, Globe, MapPin, Ticket } from "lucide-react"
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { getUserDisplayName } from "@/utils/userDisplayName"
import I18n from "@/stores/locales"
import { EventDescription } from "../events/EventDescription"
import Artwork from "./Artwork"
import { ShareButton } from "./RecordDetail"
import { t } from "./TrackGallery"
import { eventDate, eventPeriod, timeRange } from "./eventDates"
import * as styles from "./styles"

function EventPlace({ event }) {
  const street = [event.street, event.street_number].filter(Boolean).join(" ")
  const address = [...new Set([event.location || street, event.city, event.country].filter(Boolean))].join(", ")
  const title = event.online ? I18n.t("events.online") : event.location_hidden ? t("events.hidden") : event.venue || address
  const Icon = event.online ? Globe : MapPin
  if (!title) return null

  return (
    <div className="mt-5 flex items-start gap-2 [overflow-wrap:anywhere]">
      <Icon className="mt-1 size-5 shrink-0 text-primary dark:text-ring" />
      <div>
        <p className="text-lg font-semibold tracking-tight md:text-2xl">{title}</p>
        {!event.online && !event.location_hidden && title !== address && address && (
          <p className="text-sm text-muted-foreground md:text-base">{address}</p>
        )}
      </div>
    </div>
  )
}

function EventPass({ event, period, onTickets }) {
  const date = eventDate(event, event.event_start, { weekday: "long", day: "numeric", month: "long", year: "numeric" })
  return (
    <section aria-label={t("events.date_tickets")} className="bg-primary text-primary-foreground">
      <div className={cn(styles.frame, "flex flex-col items-stretch md:flex-row")}>
        <div className="flex min-w-0 flex-1 items-center gap-4 py-4 md:gap-6 md:py-6 md:pr-6">
          <CalendarDays className="hidden size-10 shrink-0 sm:block" strokeWidth={1.5} />
          <div>
            <time dateTime={event.event_start} className="block text-balance text-2xl font-semibold leading-tight tracking-[-.04em] first-letter:uppercase lg:text-4xl">
              {date || event.event_dates_formatted}
            </time>
            <p className="mt-2 flex flex-wrap items-baseline gap-x-4 gap-y-1">
              <span className="text-lg font-medium tabular-nums">{timeRange(event, event.event_start, event.event_ends)}</span>
              <span className={styles.mono}>{event.event_zone}</span>
            </p>
          </div>
        </div>
        <div className="relative flex shrink-0 items-center gap-3 border-t border-dashed border-current/55 py-4 md:border-l md:border-t-0 md:pl-9 lg:pl-14">
          <span aria-hidden className="absolute -left-2.5 -top-2.5 hidden size-5 rounded-full bg-background md:block" />
          <span aria-hidden className="absolute -bottom-2.5 -left-2.5 hidden size-5 rounded-full bg-background md:block" />
          <Button className={cn(styles.pill, "bg-primary-foreground text-primary hover:bg-primary-foreground/90")} onClick={onTickets}>
            <Ticket /> {period === "past" ? t("events.view_tickets") : I18n.t("events.show.get_tickets")}
          </Button>
          {event.shareable && <ShareButton url={"/events/" + event.slug} title={event.title} className="ml-auto" />}
        </div>
      </div>
    </section>
  )
}

function EventLineup({ event, hosts }) {
  if (!hosts.length) return null
  const label = event.participant_label
  const title = label && label !== "speakers" ? label : t("events.lineup")
  return (
    <section className={cn(styles.frame, "border-t py-9 md:py-12")}>
      <h2 className={styles.sectionTitle}>{title}</h2>
      {event.participant_description && <p className="mt-2 text-muted-foreground">{event.participant_description}</p>}
      <div className={cn(styles.grid, "mt-6")}>
        {hosts.map(host => {
          const user = host.user
          const image = host.avatar_url ? host : user || host
          const credit = <>
            <Artwork item={image} className="mb-3" />
            <h3 className="flex items-center justify-between gap-2 text-lg font-semibold leading-tight tracking-tight group-hover:underline md:text-2xl">
              {host.name}{user?.username && <ArrowUpRight className="size-5 shrink-0 text-primary dark:text-ring" />}
            </h3>
          </>
          return (
            <article key={host.id} className="min-w-0 [overflow-wrap:anywhere]">
              {user?.username ? <Link className="group block" to={"/" + user.username}>{credit}</Link> : credit}
              {host.description && <p className="mt-2 whitespace-pre-line text-sm text-muted-foreground">{host.description}</p>}
            </article>
          )
        })}
      </div>
    </section>
  )
}

function Program({ event }) {
  const days = event.event_schedules.filter(day => day.name || day.description || day.start_date || day.schedulings.length)
  if (!days.length) return null
  const first = days.find(day => day.schedulings.length)
  return (
    <section className={cn(styles.frame, "grid gap-6 border-t py-9 md:grid-cols-[32%_1fr] md:py-12")}>
      <div>
        <h2 className={cn(styles.sectionTitle, "[overflow-wrap:anywhere]")}>{event.scheduling_label || I18n.t("events.show.schedule.title")}</h2>
        <p className={cn(styles.mono, "mt-2 text-muted-foreground")}>{event.event_zone}</p>
      </div>
      <Accordion type="multiple" defaultValue={first ? [String(first.id)] : []} className="min-w-0 [overflow-wrap:anywhere]">
        {days.map(day => {
          const sessions = day.schedulings
          const title = (
            <span className="space-y-1">
              <span className="block text-2xl font-semibold tracking-[-.04em]">{day.name}</span>
              {day.start_date && <time dateTime={day.start_date} className={cn(styles.eyebrow, "text-primary dark:text-ring")}>
                {eventDate(event, day.start_date, { weekday: "short", day: "numeric", month: "short" })}
                <span>{timeRange(event, day.start_date, day.end_date)}</span>
              </time>}
            </span>
          )
          return (
            <AccordionItem key={day.id} value={String(day.id)} className="first:border-t">
              {sessions.length ? <AccordionTrigger>{title}</AccordionTrigger> : <h3 className="py-4">{title}</h3>}
              {day.description && <p className="mb-4 whitespace-pre-line text-muted-foreground">{day.description}</p>}
              {sessions.length > 0 && <AccordionContent className="pb-0">
                {sessions.map(session => (
                  <div key={session.id} className="grid gap-2 border-t py-4 lg:grid-cols-[30%_1fr]">
                    <time dateTime={session.start_date} className="mt-0.5 font-mono text-sm tabular-nums">
                      {timeRange(event, session.start_date, session.end_date)}
                    </time>
                    <div>
                      <h4 className="text-lg font-semibold tracking-tight">{session.name}</h4>
                      {session.short_description && <p className="mt-1 text-muted-foreground">{session.short_description}</p>}
                    </div>
                  </div>
                ))}
              </AccordionContent>}
            </AccordionItem>
          )
        })}
      </Accordion>
    </section>
  )
}

export default function EventDetail({ event, hosts, onTickets }) {
  const { state } = useLocation()
  const period = eventPeriod(event)
  const author = event.author
  const name = author && getUserDisplayName(author)
  return (
    <main>
      <header className="flex flex-col pt-5 md:pt-7">
        <div className={cn(styles.frame, "mb-5 flex flex-wrap items-center justify-between gap-4 md:mb-6")}>
          <Link to={{ pathname: "/events", search: state?.eventFilters }} className="inline-flex items-center gap-2 text-sm font-medium hover:underline"><ArrowLeft size={16} />{I18n.t("menu.events")}</Link>
          <span className={cn(styles.eyebrow, "text-primary dark:text-ring")}>
            <span className="size-2 rounded-full bg-current" />{t("events.status_" + period)}
          </span>
        </div>
        <div className={cn(styles.frame, "contents md:grid md:grid-cols-[1fr_38%] md:items-center md:gap-[5%] md:pb-7")}>
          <div className="mx-auto mb-5 w-[58%] max-w-[min(18rem,29svh)] md:order-last md:mb-0 md:mr-0 md:w-full md:max-w-[45svh]">
            <Artwork item={event} eager className="object-contain" />
          </div>
          <div className="contents min-w-0 md:block">
            <h1 className={cn("px-[4.5%] pb-5 md:p-0", event.title.length > 32 ? "text-[clamp(2rem,4.6vw,5rem)]" : "text-[clamp(2.6rem,7vw,7.5rem)]", styles.detailTitle)}>
              {event.title}
            </h1>
            <div className="order-last border-b px-[4.5%] pb-5 md:border-0 md:p-0">
              <EventPlace event={event} />
              {author?.username && <Link to={"/" + author.username} className="mt-5 inline-flex max-w-full items-center gap-2 text-sm hover:underline">
                <span className="size-7 shrink-0 overflow-hidden rounded-full"><Artwork item={author} small /></span>
                <span className="truncate">{t("events.organizer")} <strong>{name}</strong></span>
              </Link>}
            </div>
          </div>
        </div>
        <EventPass event={event} period={period} onTickets={onTickets} />
      </header>
      {(event.descriptionHtml ?? event.description)?.trim() && (
        <section className={cn(styles.frame, "grid gap-6 py-9 md:grid-cols-[32%_1fr] md:py-12")}>
          <h2 className={styles.sectionTitle}>{t("events.about")}</h2>
          <EventDescription description={event.description} html={event.descriptionHtml} className="min-w-0 max-w-prose text-base text-foreground md:text-lg" />
        </section>
      )}
      <EventLineup event={event} hosts={hosts} />
      <Program event={event} />
    </main>
  )
}
