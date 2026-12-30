import React, { useEffect, useRef, useState } from "react"
import { useSearchParams } from "react-router-dom"
import { ArrowRight, Search, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { cn } from "@/lib/utils"
import I18n from "@/stores/locales"
import { t } from "./TrackGallery"

export function CategoryFilter({ categories, value, onChange, label, includeAll = true }) {
  const options = includeAll ? { all: I18n.t("profile.all"), ...categories } : categories
  return (
    <ToggleGroup type="single" value={value} onValueChange={next => next && onChange(next)}
      aria-label={label} className="flex-wrap justify-start gap-0 sm:gap-1">
      {Object.entries(options).map(([key, title]) => (
        <ToggleGroupItem key={key} value={key}
          className="rounded-full px-2.5 text-muted-foreground data-[state=on]:bg-primary data-[state=on]:text-primary-foreground sm:px-4">
          {title}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  )
}

export function useCatalogFilters(categories) {
  const [params, setParams] = useSearchParams()
  const query = params.get("q")?.trim() || ""
  const type = Object.hasOwn(categories, params.get("type")) ? params.get("type") : "all"

  function update(value, category, replace) {
    const next = new URLSearchParams(params)
    if (value) next.set("q", value)
    else next.delete("q")
    if (category !== "all") next.set("type", category)
    else next.delete("type")
    setParams(next, { replace })
  }

  return {
    query, type,
    chooseType: next => update(query, next, false),
    changeQuery: (next, category = type) => update(next, category, true),
  }
}

export default function SearchField({ query, onSearch, compact = false, label = t(compact ? "search_artists" : "search") }) {
  const [value, setValue] = useState(query)
  const input = useRef(null)
  const timer = useRef(null)
  const search = useRef(onSearch)

  // Keep the latest category if a filter changes during the typing delay.
  useEffect(() => { search.current = onSearch }, [onSearch])

  useEffect(() => {
    setValue(current => current.trim() === query ? current : query)
    return () => clearTimeout(timer.current)
  }, [query])

  function submit(term) {
    clearTimeout(timer.current)
    if (term.trim() !== query) search.current(term.trim())
  }

  function change(term) {
    setValue(term)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => submit(term), 320)
  }

  function clear() {
    setValue("")
    submit("")
    input.current?.focus()
  }

  return (
    <form role="search" aria-label={label} onSubmit={event => { event.preventDefault(); submit(value) }}
      className={cn("flex items-center gap-2 border-b focus-within:border-primary dark:focus-within:border-ring",
        compact ? "w-full border-foreground/40 sm:w-64" : "gap-3 border-foreground pb-2 md:gap-5 md:pb-4")}>
      <Search aria-hidden className={cn("shrink-0", compact ? "size-4" : "size-7 text-primary md:size-12 dark:text-ring")} strokeWidth={1.8} />
      <Input ref={input} type="search" value={value} onChange={event => change(event.target.value)}
        autoFocus={!compact && !query} autoComplete="off" spellCheck={false} placeholder={label}
        aria-label={label} enterKeyHint="search"
        className={cn("min-w-0 flex-1 rounded-none border-none px-0 shadow-none focus-visible:ring-0 [&::-webkit-search-cancel-button]:hidden",
          compact ? "h-10" : "h-auto py-0 text-[clamp(2rem,8vw,3.5rem)] font-bold leading-tight tracking-[-.055em] placeholder:text-foreground/40 md:text-[clamp(3rem,6.6vw,5.75rem)]")} />
      {value && (
        <Button variant="ghost" type="button" size="icon" className={cn("shrink-0 rounded-full", !compact && "md:[&_svg]:size-6")}
          onClick={clear} aria-label={t("clear_search")}><X /></Button>
      )}
      {!compact && <Button type="submit" size="icon" className="size-10 shrink-0 rounded-full shadow-none md:size-16 [&_svg]:size-5 md:[&_svg]:size-8"
        aria-label={t("search")} onClick={() => { if (!value) input.current?.focus() }}><ArrowRight /></Button>}
    </form>
  )
}
