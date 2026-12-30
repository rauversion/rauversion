import I18n from "@/stores/locales"

// Rails resolves event time zones (including Rails aliases) to an IANA name.
export function eventDate(event, value, options) {
  if (!value) return ""
  return new Intl.DateTimeFormat(I18n.locale, { timeZone: event.event_zone || "UTC", ...options }).format(new Date(value))
}

export function clockTime(event, value) {
  return eventDate(event, value, { hour: "2-digit", minute: "2-digit", hourCycle: "h23" })
}

export function eventPeriod(event) {
  const now = Date.now()
  const start = Date.parse(event.event_start)
  if (start > now) return "upcoming"
  return Date.parse(event.event_ends) > now ? "live" : "past"
}

export function timeRange(event, start, end) {
  if (!start || !end || Date.parse(end) <= Date.parse(start)) return clockTime(event, start)
  const date = { day: "numeric", month: "short" }
  if (eventDate(event, start, { year: "numeric" }) !== eventDate(event, end, { year: "numeric" })) date.year = "numeric"
  const overnight = eventDate(event, start, date) !== eventDate(event, end, date)
  return clockTime(event, start) + " – " + (overnight ? eventDate(event, end, date) + ", " : "") + clockTime(event, end)
}
