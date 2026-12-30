import React from "react"
import { Link, useLocation } from "react-router-dom"
import {
  ArrowUpRight, CalendarClock, CalendarDays, ChevronDown, Disc3, Headphones,
  Laptop, Mic2, Music, Newspaper, Package, Store, Users,
} from "lucide-react"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
import {
  NavigationMenu, NavigationMenuContent, NavigationMenuItem, NavigationMenuLink,
  NavigationMenuList, NavigationMenuTrigger,
} from "@/components/ui/navigation-menu"
import { SheetClose } from "@/components/ui/sheet"
import { cn } from "@/lib/utils"
import I18n from "@/stores/locales"

const label = key => I18n.t("menu." + key)
const nav = key => I18n.t("gallery.navigation." + key)
const accent = "text-primary dark:text-ring"

function entry(key, href, icon) {
  return {
    title: I18n.t("menu_main." + key + ".title"),
    description: I18n.t("menu_main." + key + ".description"),
    href, icon,
  }
}

export function catalogSections(gallery) {
  const eventLink = mode => gallery ? "/events?mode=" + mode : "/events"
  const tracks = entry("music.all", "/tracks", Music)
  return [
    {
      key: "magazine", title: label("magazine"), href: "/articles",
      action: I18n.t("gallery.magazine.all"), color: "bg-[#ffafd9] text-black",
      items: [
        entry("magazine.news", "/articles/c/news", Newspaper),
        entry("magazine.interviews", "/articles/c/interviews", Users),
        entry("magazine.reviews", "/articles/c/reviews", Headphones),
        entry("magazine.releases", "/articles/c/releases", Music),
      ],
    },
    {
      key: "events", title: label("events"), href: "/events",
      action: nav("all_events"), color: "bg-[#ff7147] text-black",
      items: [
        entry("events.physical", eventLink("physical"), CalendarDays),
        entry("events.digital", eventLink("digital"), Laptop),
        entry("events.hybrid", eventLink("hybrid"), CalendarClock),
      ],
    },
    {
      key: "music", title: label("music"), href: tracks.href,
      action: tracks.title, color: "bg-primary text-primary-foreground",
      items: [
        ...(!gallery ? [tracks] : []),
        entry("music.artists", "/artists", Users),
        entry("music.playlists", "/playlists", Headphones),
        entry("music.releases", "/albums", Disc3),
        ...(gallery ? [{ href: "/dj-sets", icon: Music, title: I18n.t("gallery.mixes"), description: nav("mixes") }] : []),
      ],
    },
    {
      key: "store", title: label("store"), href: "/store",
      action: I18n.t("menu_main.store.title"), color: "bg-[#d3ff55] text-black",
      items: [
        entry("store.services", "/store/services", CalendarClock),
        entry("store.performers", "/store/performers", Mic2),
        entry("store.music", "/store/music", Music),
        entry("store.gear", "/store/gear", Package),
        entry("store.merch", "/store/merch", Store),
        entry("store.accessories", "/store/accessories", Package),
      ],
    },
  ]
}

function SectionArt({ section }) {
  const motion = "motion-safe:transition-transform motion-safe:duration-300 group-hover/poster:-translate-y-1.5"
  if (section === "music") return (
    <span aria-hidden className={cn("gallery-vinyl absolute -bottom-20 -left-6 size-44 md:-bottom-24 md:size-52 lg:-bottom-32 lg:-left-8 lg:size-64", motion)} />
  )
  if (section === "store") return (
    <img src="/images/store/35d0e2f0-4add-44ad-b6b4-936b6175b1ed.png" alt=""
      className={cn("absolute -bottom-2 left-0 h-[62%] w-full object-cover mix-blend-multiply", motion)} />
  )
  return (
    <svg aria-hidden viewBox="0 0 260 108" className={cn("absolute inset-x-0 -bottom-2 w-full", motion)} fill="none" stroke="currentColor" strokeWidth="2.5">
      {Array.from({ length: 15 }, (_, i) => section === "magazine"
        ? <rect key={i} x="60" y="13" width="124" height="164" transform={"rotate(" + (i * 4 - 32) + " 122 147)"} />
        : <ellipse key={i} cx={i * 11 + 53} cy="91" rx="38" ry="76" transform={"rotate(" + (i * 6 - 42) + " " + (i * 11 + 53) + " 91)"} />)}
    </svg>
  )
}

function Poster({ section }) {
  return (
    <NavigationMenuLink asChild>
      <Link to={section.href} className={cn("group/poster relative isolate flex min-h-56 items-start justify-between overflow-hidden p-3 focus-visible:outline-2 focus-visible:-outline-offset-4 md:p-4 lg:p-5", section.color)}>
        <SectionArt section={section.key} />
        <span className="relative text-balance text-[clamp(1.25rem,3.2vw,2.125rem)] font-bold leading-[.98] tracking-[-.055em]">{section.action}</span>
        <ArrowUpRight className="relative size-5 shrink-0 lg:size-7" />
      </Link>
    </NavigationMenuLink>
  )
}

function SectionContent({ section, gallery, active }) {
  const store = section.key === "store"
  return (
    <div className={cn(gallery && "grid w-[min(92vw,60rem)] grid-cols-[28%_1fr] p-3")}>
      {gallery && <Poster section={section} />}
      <ul className={cn("grid grid-cols-2", gallery ? "content-center gap-4 py-4 pl-5 pr-2 md:gap-x-6 lg:gap-y-5 lg:px-8 lg:py-6" :
        store ? "w-[720px] grid-cols-[0.85fr_1fr_1fr] gap-3 p-4" : "w-[600px] gap-3 p-4")}>
        {!gallery && store && (
          <li className="row-span-3">
            <NavigationMenuLink asChild>
              <Link to={section.href} className="flex h-full min-h-[220px] flex-col justify-end rounded-md bg-muted p-6 hover:bg-muted/80">
                <Store className="mb-2 size-6" />
                <span className="mb-2 mt-4 text-lg font-medium">{section.action}</span>
                <span className="text-sm leading-tight text-muted-foreground">{I18n.t("menu_main.store.descr")}</span>
              </Link>
            </NavigationMenuLink>
          </li>
        )}
        {section.items.map(({ title, href, description, icon: Icon }) => (
          <li key={href + title}>
            <NavigationMenuLink active={active(href)} asChild>
              <Link to={href} className={cn("block outline-none", gallery
                ? "group/item relative hover:text-primary focus-visible:text-primary data-[active]:text-primary md:pl-7 lg:pl-8 dark:hover:text-ring dark:focus-visible:text-ring dark:data-[active]:text-ring"
                : "rounded-md p-3 hover:bg-accent focus:bg-accent")}>
                <span className={cn("flex items-center gap-2", gallery ? "font-semibold leading-tight tracking-[-.04em] group-focus-visible/item:underline lg:text-lg" : "text-sm font-medium")}>
                  <Icon className={gallery ? cn("absolute left-0 hidden size-5 md:block", accent) : "size-4"} />
                  {title}
                </span>
                <p className="mt-1 text-sm leading-snug text-muted-foreground">{description}</p>
              </Link>
            </NavigationMenuLink>
          </li>
        ))}
      </ul>
    </div>
  )
}

const tab = "h-full rounded-none bg-transparent px-1 text-sm font-medium tracking-tight text-foreground hover:bg-transparent hover:text-primary focus:bg-transparent focus-visible:underline data-[state=open]:bg-transparent data-[state=open]:text-primary md:px-2 dark:hover:text-ring dark:data-[state=open]:text-ring"

export function DesktopNavigation({ sections, gallery }) {
  const { pathname, search } = useLocation()
  const active = href => href.includes("?") ? href === pathname + search : href === pathname
  return (
    <NavigationMenu aria-label={I18n.t("gallery.catalog")} skipDelayDuration={gallery ? 0 : undefined}
      className={gallery ? "static z-40 order-3 ml-auto hidden h-11 flex-none sm:flex min-[75rem]:order-none min-[75rem]:mx-auto min-[75rem]:h-full [&>div:first-child]:h-full" : "ml-8 hidden lg:flex"}
      viewportProps={gallery ? {
        containerClassName: "inset-x-0",
        className: "mt-0 max-h-[calc(100dvh-8rem)] w-[var(--radix-navigation-menu-viewport-width)] overflow-y-auto rounded-none border-x-0 border-t-0 shadow-[0_14px_30px_-12px_rgba(0,0,0,0.23)]",
      } : undefined}>
      <NavigationMenuList className={gallery ? "h-full space-x-0 2xl:space-x-2" : undefined}>
        {sections.map(section => {
          const selected = [section.href, ...section.items.map(item => item.href)].some(href => pathname === href || pathname.startsWith(href + "/"))
          return (
            <NavigationMenuItem key={section.key} className={gallery ? "h-full" : undefined}>
              <NavigationMenuTrigger className={gallery ? cn(tab, selected && accent) : "px-3 text-default hover:bg-muted"}>
                {section.title}
              </NavigationMenuTrigger>
              <NavigationMenuContent className={gallery ? "absolute w-auto" : undefined}>
                <SectionContent section={section} gallery={gallery} active={active} />
              </NavigationMenuContent>
            </NavigationMenuItem>
          )
        })}
        {gallery && (
          <NavigationMenuItem className="h-full">
            <NavigationMenuLink asChild active={pathname.startsWith("/courses")}>
              <Link to="/courses" className={cn(tab, "flex items-center data-[active]:text-primary dark:data-[active]:text-ring")}>
                {I18n.t("courses.admin_page.courses")}
              </Link>
            </NavigationMenuLink>
          </NavigationMenuItem>
        )}
      </NavigationMenuList>
    </NavigationMenu>
  )
}

export function MobileSection({ section, gallery }) {
  const { pathname, search } = useLocation()
  const items = gallery || section.key === "store"
    ? [{ href: section.href, title: section.action, icon: ArrowUpRight }, ...section.items]
    : section.items
  const matches = items.some(({ href }) => href === pathname || pathname.startsWith(href + "/"))
  return (
    <Collapsible defaultOpen={gallery && matches} className={gallery ? "" : "border-b"}>
      <CollapsibleTrigger className={cn("group flex w-full items-center justify-between text-left", gallery
        ? "py-3 text-3xl font-semibold leading-tight tracking-[-.045em] hover:text-primary data-[state=open]:text-primary dark:data-[state=open]:text-ring"
        : "p-4 text-sm font-medium")}>
        {section.title}
        <ChevronDown className={cn("transition-transform group-data-[state=open]:rotate-180", gallery ? "size-6" : "size-4")} />
      </CollapsibleTrigger>
      <CollapsibleContent className={gallery ? "pb-3" : "p-2"}>
        {items.map(({ href, title, icon: Icon }) => (
          <SheetClose asChild key={href + title}>
            <Link to={href} aria-current={pathname + search === href ? "page" : undefined}
              className={cn("flex items-center gap-3 hover:underline", gallery
                ? "min-h-11 text-base tracking-tight aria-[current]:text-primary dark:aria-[current]:text-ring"
                : "rounded-md px-3 py-2 text-sm hover:bg-muted")}>
              <Icon className={gallery ? cn("size-[18px]", accent) : "size-4"} /> {title}
            </Link>
          </SheetClose>
        ))}
      </CollapsibleContent>
    </Collapsible>
  )
}
