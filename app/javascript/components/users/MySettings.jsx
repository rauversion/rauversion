import React, { useEffect } from "react"
import { Link, Outlet, useLocation, useParams } from "react-router-dom"
import { useQuery, useQueryClient } from "@tanstack/react-query"
import { get } from "@rails/request.js"
import {
  Bell, ChevronDown, CreditCard, Link2, LockKeyhole, Mail, Podcast, RadioTower,
  Settings2, SlidersHorizontal, UserRound, Users, Wallet,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Skeleton } from "@/components/ui/skeleton"
import { cn } from "@/lib/utils"
import useAuthStore from "@/stores/authStore"
import { GalleryError } from "../gallery/TrackGallery"
import * as styles from "../gallery/styles"
import { t } from "./settings/SettingsUI"

const icons = {
  profile: UserRound, email: Mail, security: LockKeyhole, notifications: Bell,
  social_links: Link2, podcast: Podcast, radio: RadioTower, stripe: Wallet,
  transbank: CreditCard, invitations: Users, integrations: Settings2,
}
const personal = ["profile", "email", "security", "notifications"]
const link = "flex min-h-11 items-center gap-3 rounded-full px-4 text-base font-medium tracking-tight hover:bg-muted aria-[current=page]:bg-primary aria-[current=page]:text-primary-foreground [&_svg]:size-[18px]"

function Navigation({ items, username }) {
  const { pathname } = useLocation()
  const section = pathname.split("/").filter(Boolean)[2] || "profile"
  const visible = items.filter(item => !item.hidden)
  const groups = [
    ["account", visible.filter(item => personal.includes(item.namespace))],
    ["creator", visible.filter(item => !personal.includes(item.namespace))],
  ]

  function links(mobile) {
    return groups.map(([group, entries]) => {
      if (!entries.length) return null
      const heading = <span className={cn(styles.eyebrow, "mb-2 px-4 text-muted-foreground")}>{t("nav." + group)}</span>
      return (
        <div key={group} className="space-y-0.5">
          {mobile ? <DropdownMenuLabel className="p-0">{heading}</DropdownMenuLabel> : heading}
          {entries.map(({ namespace, title, sub }) => {
            const Icon = icons[namespace] || Settings2
            const item = (
              <Link key={namespace} to={"/" + username + "/settings/" + namespace}
                className={link} aria-current={section === namespace ? "page" : undefined} title={sub}>
                <Icon />{icons[namespace] ? t("nav." + namespace) : title}
              </Link>
            )
            return mobile ? <DropdownMenuItem asChild key={namespace} className="cursor-pointer rounded-full">{item}</DropdownMenuItem> : item
          })}
        </div>
      )
    })
  }

  return (
    <nav aria-label={t("nav.title")} className="@3xl:[@media(min-height:750px)]:sticky @3xl:top-7 @3xl:self-start">
      <div className="hidden @3xl:block">
        <h2 className="mb-7 text-[1.75rem] font-semibold leading-tight tracking-[-.05em]">{t("nav.title")}</h2>
        <div className="-ml-4 space-y-7">{links(false)}</div>
      </div>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="secondary" className="h-10 gap-2 rounded-full px-4 shadow-none @3xl:hidden">
            <SlidersHorizontal />{t("nav.title")}<ChevronDown />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="max-h-[min(70svh,var(--radix-dropdown-menu-content-available-height))] w-64 space-y-5 overflow-auto border-0 p-3 shadow-[0_6px_32px_#0002] dark:ring-1 dark:ring-border">
          {links(true)}
        </DropdownMenuContent>
      </DropdownMenu>
    </nav>
  )
}

export default function MySettings() {
  const { username } = useParams()
  const currentId = useAuthStore(state => state.currentUser?.id)
  const client = useQueryClient()
  const queryKey = ["user-settings", window.ENV.TENANT_ID, currentId, username]
  const { data, isPending, refetch } = useQuery({
    queryKey,
    staleTime: Infinity,
    gcTime: 0,
    retry: 1,
    queryFn: async ({ signal }) => {
      const response = await get("/" + username + "/settings.json", { responseKind: "json", signal })
      if (!response.ok) throw new Error("Settings unavailable")
      return response.json
    },
  })
  const title = t("nav.title")
  useEffect(() => {
    const previous = document.title
    document.title = [title, window.ENV.APP_NAME].filter(Boolean).join(" | ")
    return () => { document.title = previous }
  }, [title])

  function updateUser(changes) {
    client.setQueryData(queryKey, old => old && ({ ...old, user: { ...old.user, ...changes } }))
  }

  if (isPending) return (
    <div className={cn(styles.frame, "space-y-6 pt-10")} role="status" aria-label={t("loading")}>
      <Skeleton className="h-12 w-1/2" /><Skeleton className="h-48 w-full" />
    </div>
  )
  if (!data) return <GalleryError message={t("load_error")} retry={() => refetch()} />

  return (
    <div className="@container">
      <div className={cn(styles.frame, "grid max-w-[1340px] grid-cols-1 gap-6 py-6 @3xl:grid-cols-[13rem_minmax(0,1fr)] @3xl:gap-[6%] @3xl:py-11 @5xl:grid-cols-[15rem_minmax(0,1fr)]")}>
        <Navigation items={data.menu_items} username={data.user.username} />
        <main className="@container min-w-0 pb-12" key={currentId}>
          <Outlet context={{ ...data, updateUser, refetch }} />
        </main>
      </div>
    </div>
  )
}
