import React, { useEffect, useRef, useState } from "react"
import { Link, useLocation } from "react-router-dom"
import { useInfiniteQuery, useQueryClient } from "@tanstack/react-query"
import { get, post } from "@rails/request.js"
import {
  AlignJustify, ArrowUpRight, ChevronDown, Grid2x2, Heart, LayoutGrid, List, Loader2,
  PanelLeft, PanelLeftClose, Pause, Play, Plus,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { DropdownMenu, DropdownMenuContent, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet"
import { Textarea } from "@/components/ui/textarea"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"
import { useToast } from "@/hooks/use-toast"
import { cn } from "@/lib/utils"
import useAudioStore from "@/stores/audioStore"
import useAuthStore from "@/stores/authStore"
import I18n from "@/stores/locales"
import Artwork from "../gallery/Artwork"
import * as styles from "../gallery/styles"

const t = (key, options) => I18n.t("music_library_layout." + key, options)
const filters = ["all", "playlists", "albums", "artists", "likes"]
const PLAYLIST_TYPES = [
  { value: "playlist", labelKey: "playlist_types.playlist" },
  { value: "album", labelKey: "playlist_types.album" },
  { value: "ep", labelKey: "playlist_types.ep" },
  { value: "single", labelKey: "playlist_types.single" },
  { value: "compilation", labelKey: "playlist_types.compilation" },
]

const SORT_OPTIONS = [
  { id: "recent", labelKey: "sort_options.recent" },
  { id: "recently_added", labelKey: "sort_options.recently_added" },
  { id: "alphabetical", labelKey: "sort_options.alphabetical" },
  { id: "creator", labelKey: "sort_options.creator" },
]

const VIEW_MODES = [
  { id: "list", labelKey: "view_modes.list", icon: List },
  { id: "compact-list", labelKey: "view_modes.compact_list", icon: AlignJustify },
  { id: "grid", labelKey: "view_modes.grid", icon: Grid2x2 },
  { id: "compact-grid", labelKey: "view_modes.compact_grid", icon: LayoutGrid },
]

function formatItemMeta(item) {
  switch (item.entity_type) {
    case "playlist":
      return t("item_meta.playlist", { count: item.track_count || 0 })
    case "album":
      return t("item_meta.album", {
        type: t(`playlist_types.${item.playlist_type || "album"}`),
        count: item.track_count || 0,
      })
    case "artist":
      return item.subtitle
        ? t("item_meta.artist_with_subtitle", { subtitle: item.subtitle })
        : t("item_meta.artist")
    case "likes":
      return t("item_meta.likes", { count: item.track_count || 0 })
    default:
      return item.subtitle || ""
  }
}

function CreatePlaylistDialog({ open, onOpenChange, onCreated }) {
  const { toast } = useToast()
  const [submitting, setSubmitting] = useState(false)
  const [title, setTitle] = useState("")
  const [description, setDescription] = useState("")
  const [playlistType, setPlaylistType] = useState("playlist")

  const resetForm = () => {
    setTitle("")
    setDescription("")
    setPlaylistType("playlist")
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (!title.trim()) return

    setSubmitting(true)

    try {
      const response = await post("/playlists.json", {
        responseKind: "json",
        body: JSON.stringify({
          playlist: {
            title: title.trim(),
            description: description.trim(),
            playlist_type: playlistType,
          },
        }),
      })

      if (!response.ok) {
        throw new Error(t("create_playlist.error_description"))
      }

      toast({
        title: t("create_playlist.success_title"),
        description: t("create_playlist.success_description"),
      })

      const nextFilter = playlistType === "playlist" ? "playlists" : "albums"
      resetForm()
      onOpenChange(false)
      onCreated(nextFilter)
    } catch (error) {
      toast({
        title: t("error_title"),
        description: error.message || t("create_playlist.error_description"),
        variant: "destructive",
      })
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92svh] w-[92vw] overflow-y-auto rounded-md border-0 bg-background text-foreground sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="text-3xl tracking-[-.045em]">{t("create_playlist.title")}</DialogTitle>
          <DialogDescription>
            {t("create_playlist.description")}
          </DialogDescription>
        </DialogHeader>

        <form className="space-y-4" onSubmit={handleSubmit}>
          <div className="space-y-2">
            <Label htmlFor="playlist-title">{t("create_playlist.name_label")}</Label>
            <Input
              id="playlist-title"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder={t("create_playlist.name_placeholder")}
              className="border-border bg-background text-foreground"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="playlist-type">{t("create_playlist.type_label")}</Label>
            <Select value={playlistType} onValueChange={setPlaylistType}>
              <SelectTrigger id="playlist-type" className="border-border bg-background text-foreground">
                <SelectValue placeholder={t("create_playlist.type_placeholder")} />
              </SelectTrigger>
              <SelectContent className="border-border bg-popover text-popover-foreground">
                {PLAYLIST_TYPES.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {t(option.labelKey)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="playlist-description">{t("create_playlist.description_label")}</Label>
            <Textarea
              id="playlist-description"
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder={t("create_playlist.description_placeholder")}
              className="min-h-28 border-border bg-background text-foreground"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="ghost"
              onClick={() => onOpenChange(false)}
              className="rounded-full text-muted-foreground hover:text-foreground"
            >
              {t("create_playlist.cancel")}
            </Button>
            <Button className={styles.pill} type="submit" disabled={submitting || !title.trim()}>
              {submitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {t("create_playlist.submit")}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}

function LibraryArtwork({ item, className }) {
  const classes = cn("aspect-square shrink-0 rounded-[3px]", item.artwork_style === "circle" && "rounded-full", className)
  if (item.entity_type === "likes") return (
    <span className={cn(classes, "grid place-items-center bg-primary text-primary-foreground")}>
      <Heart className="size-[45%] fill-current" />
    </span>
  )
  return <Artwork item={{ id: item.entity_id, artwork_url: item.image_url }} small className={classes} />
}

function LibraryItem({ item, rail, view, active, playing, onNavigate }) {
  const grid = view.endsWith("grid")
  const dense = view.startsWith("compact")
  const title = item.entity_type === "likes" ? I18n.t("gallery.saved") : item.title
  const meta = formatItemMeta(item)
  const paused = !active || !playing
  const Icon = paused ? Play : Pause

  function toggle() {
    const player = useAudioStore.getState()
    if (active && playing) return player.pause()
    player.setPlaylist(item.track_ids)
    player.play(active ? player.currentTrackId : item.primary_track_id)
  }

  if (rail) return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button asChild={Boolean(item.href)} size="icon" variant="ghost" title={title} aria-label={title}
          onClick={item.href ? undefined : toggle} disabled={!item.href && !item.playable}
          className={cn("size-11 shrink-0 rounded-[3px] p-0 transition-opacity hover:opacity-75",
            item.artwork_style === "circle" && "rounded-full", active && "ring-2 ring-ring ring-offset-2 ring-offset-background")}>
          {item.href ? <Link to={item.href}><LibraryArtwork item={item} className="size-full" /></Link> :
            <LibraryArtwork item={item} className="size-full" />}
        </Button>
      </TooltipTrigger>
      <TooltipContent side="right" sideOffset={10} className="max-w-56">{title} · {meta}</TooltipContent>
    </Tooltip>
  )

  const text = (
    <>
      <span className={cn("block truncate font-semibold leading-tight tracking-[-.035em]", dense ? "text-sm" : "text-base",
        active && "text-primary dark:text-ring")}>{title}</span>
      <span className={cn("mt-0.5 block truncate text-muted-foreground", dense ? "text-xs" : "text-sm")}>{meta}</span>
      {!dense && item.owner_name && item.entity_type !== "likes" &&
        <span className="mt-0.5 block truncate text-xs text-muted-foreground">{item.owner_name}</span>}
      {view === "list" && item.description && <span className="mt-1 line-clamp-2 text-sm text-muted-foreground [overflow-wrap:anywhere]">{item.description}</span>}
    </>
  )
  return (
    <div className={cn("group relative min-w-0", !grid && "flex items-center gap-3")}>
      <LibraryArtwork item={item} className={grid ? "mb-2 w-full" : dense ? "size-10" : "size-14"} />
      {item.href ? (
        <Link className="min-w-0 flex-1 after:absolute after:inset-0 hover:[&>span:first-child]:underline"
          title={title} to={item.href} onClick={onNavigate}>{text}</Link>
      ) : <div className="min-w-0 flex-1">{text}</div>}
      {item.playable && item.primary_track_id ? (
        <Button type="button" size="icon" variant={grid || active ? "default" : "ghost"}
          aria-label={I18n.t(paused ? "gallery.play" : "gallery.pause") + " · " + title} onClick={toggle}
          className={cn("relative size-9 shrink-0 rounded-full shadow-none [&_svg]:fill-current",
            grid && "absolute right-1.5 top-1.5", dense && "size-8")}>
          <Icon />
        </Button>
      ) : !grid && item.href && <ArrowUpRight className="mx-2 size-5 shrink-0 text-primary dark:text-ring" />}
    </div>
  )
}

function LibraryFilters({ filter, counts, sort, view, onFilter, onSort, onView }) {
  return (
    <>
      <ToggleGroup type="single" aria-label={t("library_label")} value={filter} onValueChange={id => id && onFilter(id)}
        className="-mx-1 flex-wrap justify-start gap-0.5">
        {filters.map(id => (
          <ToggleGroupItem key={id} value={id}
            className="gap-1.5 rounded-full px-1 text-xs text-muted-foreground data-[state=on]:bg-primary data-[state=on]:text-primary-foreground @sm:px-2 @sm:text-[13px] @md:px-2.5 @md:text-sm">
            {t("filters." + id)}
            {counts[id] != null && <span className={cn(styles.mono, "sr-only opacity-80 @md:not-sr-only")}>{counts[id]}</span>}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
      <div className="flex items-center justify-between gap-x-2">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" className="-ml-2 min-w-0 rounded-full px-2" aria-label={t("sort_by")}>
              <span className="truncate">{t("sort_options." + sort)}</span><ChevronDown />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start">
            <DropdownMenuRadioGroup value={sort} onValueChange={onSort}>
              {SORT_OPTIONS.map(option =>
                <DropdownMenuRadioItem value={option.id} key={option.id}>{t(option.labelKey)}</DropdownMenuRadioItem>)}
            </DropdownMenuRadioGroup>
          </DropdownMenuContent>
        </DropdownMenu>
        <ToggleGroup type="single" value={view} onValueChange={mode => mode && onView(mode)}
          aria-label={t("view_as")} className="-mr-1 shrink-0 gap-0">
          {VIEW_MODES.map(({ id, labelKey, icon: Icon }) => (
            <ToggleGroupItem key={id} value={id} aria-label={t(labelKey)} title={t(labelKey)}
              className="size-9 rounded-full text-muted-foreground data-[state=on]:bg-transparent data-[state=on]:text-primary dark:data-[state=on]:text-ring [&_svg]:size-[18px]">
              <Icon />
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </div>
    </>
  )
}

export function MusicLibrarySidebar({ rail = false, onExpand, onCollapse, onNavigate, drawer = false }) {
  const userId = useAuthStore(state => state.currentUser?.id)
  const currentId = useAudioStore(state => state.currentTrackId)
  const playing = useAudioStore(state => state.isPlaying)
  const [filter, setFilter] = useState("all")
  const [sort, setSort] = useState("recent")
  const [view, setView] = useState("list")
  const [creating, setCreating] = useState(false)
  const client = useQueryClient()
  const viewport = useRef(null)
  const sentinel = useRef(null)
  const { data, isPending, isError, refetch, fetchNextPage, hasNextPage, isFetchingNextPage, isFetchNextPageError } = useInfiniteQuery({
    queryKey: ["music-library", userId, window.ENV.TENANT_ID, filter, sort],
    enabled: Boolean(userId),
    initialPageParam: 1,
    queryFn: async ({ pageParam, signal }) => {
      const response = await get("/api/v1/me/music_library", {
        query: { filter, sort, page: pageParam }, responseKind: "json", signal,
      })
      if (!response.ok) throw new Error(t("library_load_error"))
      return response.json
    },
    getNextPageParam: page => page.metadata.next_page,
    staleTime: 15000,
    retry: 1,
  })
  const first = data?.pages[0]
  const items = Array.from(new Map(data?.pages.flatMap(page => page.collection.map(item => [item.id, item]))).values())

  useEffect(() => { viewport.current?.scrollTo({ top: 0 }) }, [filter, sort])
  useEffect(() => {
    if (!hasNextPage || isFetchingNextPage || isError || !sentinel.current) return
    const observer = new IntersectionObserver(entries => {
      if (entries[0].isIntersecting) fetchNextPage()
    }, { root: viewport.current, rootMargin: "0px 0px 150px" })
    observer.observe(sentinel.current)
    return () => observer.disconnect()
  }, [hasNextPage, isFetchingNextPage, isError, fetchNextPage, rail, view, items.length])

  const create = (
    <Button type="button" onClick={() => setCreating(true)} variant={rail ? "ghost" : "default"}
      aria-label={t("create_playlist_tooltip")} title={t("create_playlist_tooltip")}
      className={cn("rounded-full shadow-none", rail ? styles.icon : "px-2.5 @sm:px-4")}>
      <Plus />{!rail && <span className="hidden @sm:inline">{t("create")}</span>}
    </Button>
  )

  return (
    <div className="@container flex h-full min-h-0 flex-col bg-background text-foreground">
      {rail ? (
        <div className="flex flex-col items-center gap-1 pb-4">
          {onExpand ? (
            <Button onClick={onExpand} variant="ghost" size="icon" className={styles.icon} aria-label={t("open_library")} title={t("open_library")}>
              <PanelLeft />
            </Button>
          ) : <MusicLibraryTrigger />}
          {create}
        </div>
      ) : (
        <div className={cn("space-y-4 px-3 pb-4", drawer && "px-5 pt-6 sm:px-7 sm:pt-8")}>
          <div className={cn("flex items-center gap-2", drawer && "pr-10")}>
            <h2 className={cn("mr-auto min-w-0 text-2xl font-semibold leading-none tracking-[-.05em] @xs:text-3xl", drawer && "font-bold @sm:text-4xl @md:text-5xl")}>
              {t("my_music")}
              {first && <sup className="ml-1.5 align-top text-sm font-semibold tracking-normal text-primary dark:text-ring top-0">
                ({String(first.metadata.total_count).padStart(2, "0")})
              </sup>}
            </h2>
            {create}
            {onCollapse && <Button variant="ghost" aria-label={t("collapse_library")} onClick={onCollapse} size="icon" className={styles.icon}>
              <PanelLeftClose />
            </Button>}
          </div>
          <LibraryFilters filter={filter} counts={first?.counts || {}} sort={sort} view={view}
            onFilter={setFilter} onSort={setSort} onView={setView} />
        </div>
      )}
      <div ref={viewport} className={cn("min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 pb-6",
        rail && "px-0 pt-1 [scrollbar-width:none]", drawer && "px-5 sm:px-7")}>
        <TooltipProvider delayDuration={120}>
          <div className={cn(rail ? "flex flex-col items-center gap-4" :
            view === "grid" ? "grid grid-cols-2 gap-x-4 gap-y-6" :
            view === "compact-grid" ? "grid grid-cols-3 gap-x-3 gap-y-5" :
            view === "compact-list" ? "space-y-3" : "space-y-5")}>
            {items.map(item => (
              <LibraryItem key={item.id} item={item} rail={rail} view={view} onNavigate={onNavigate}
                active={item.track_ids?.includes(String(currentId))} playing={playing} />
            ))}
          </div>
        </TooltipProvider>
        {(isPending || isFetchingNextPage) && <div className={styles.notice} role="status" aria-label={t("loading_library")}><Loader2 className="size-4 animate-spin" /></div>}
        {!isPending && !isError && !items.length && <p className={cn(styles.notice, "text-center", rail && "text-xs")}>
          {t(rail ? "empty_short" : "empty_filter")}
        </p>}
        {isError && <div className={styles.notice} role="alert">
          {!rail && t(isFetchNextPageError ? "library_load_more_error" : "library_load_error")}
          <Button variant="link" className="px-0 text-xs dark:text-ring" onClick={() => isFetchNextPageError ? fetchNextPage() : refetch()}>
            {I18n.t("gallery.retry")}
          </Button>
        </div>}
        {hasNextPage && <div ref={sentinel} className="h-px" />}
      </div>
      <CreatePlaylistDialog open={creating} onOpenChange={setCreating} onCreated={next => {
        setFilter(next)
        setSort("recent")
        client.invalidateQueries({ queryKey: ["music-library", userId] })
      }} />
    </div>
  )
}

export function MusicLibraryTrigger({ showLabel = false }) {
  return (
    <SheetTrigger asChild>
      <Button type="button" variant="ghost" className={cn("rounded-full", showLabel ? "mb-4" : cn(styles.icon, "p-0"))}
        aria-label={t("open_library_button")} title={t("open_library_button")}>
        <PanelLeft />{showLabel && t("open_library_button")}
      </Button>
    </SheetTrigger>
  )
}

// Keep the same sheet mounted when its trigger moves between the rail and the header.
export function MusicLibraryDrawer({ children }) {
  const [open, setOpen] = useState(false)
  const location = useLocation()
  useEffect(() => setOpen(false), [location.key])
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      {children}
      <SheetContent side="left" aria-describedby={undefined}
        className="h-dvh w-[min(100vw,530px)] border-0 bg-background p-0 shadow-none sm:max-w-none [&>button]:right-4 [&>button]:top-6 [&>button]:rounded-full [&>button]:p-2.5 sm:[&>button]:right-6 sm:[&>button]:top-9">
        <SheetTitle className="sr-only">{t("sheet_title")}</SheetTitle>
        <MusicLibrarySidebar drawer onNavigate={() => setOpen(false)} />
      </SheetContent>
    </Sheet>
  )
}
