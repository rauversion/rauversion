import React, { useEffect, useRef, useState } from "react"
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom"
import { ArrowUpRight, Check, Pencil, Plus } from "lucide-react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { getUserDisplayName } from "@/utils/userDisplayName"
import I18n from "@/stores/locales"
import Artwork from "./Artwork"
import { ShareButton } from "./RecordDetail"
import { t } from "./TrackGallery"
import useGalleryMetadata from "./useGalleryMetadata"
import * as styles from "./styles"

export default function ArtistProfile({ user, menuItems, context, onFollow, editor, signedIn, owner }) {
  useGalleryMetadata(user, "profile")
  const [busy, setBusy] = useState(false)
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const tabs = useRef(null)
  const name = getUserDisplayName(user)
  const path = "/" + user.username
  const aboutPath = path + "/about"
  const banner = user.profile_header_url?.large
  const hasBanner = banner && !banner.includes("/images/default-sq")
  const location = [user.city, user.country].filter(Boolean).join(", ")
  // The profile and follow endpoints call the follower total "following_count".
  const stats = [
    ["tracks", user.stats.tracks_count],
    ["mixes", user.stats.mixes_count],
    ["followers", user.stats.following_count],
    ["followings", user.stats.followers_count],
  ]

  useEffect(() => {
    const bar = tabs.current
    const active = bar.querySelector('[aria-current="page"]')
    if (active && bar.scrollWidth > bar.clientWidth) {
      bar.scrollLeft = active.offsetLeft - (bar.clientWidth - active.offsetWidth) / 2
    }
  }, [pathname])

  async function follow() {
    if (!signedIn) return navigate("/users/sign_in")
    setBusy(true)
    try {
      await onFollow()
    } finally {
      setBusy(false)
    }
  }

  return (
    <main>
      <header className={cn("relative isolate", hasBanner && "bg-black text-white")}>
        {hasBanner && <img src={banner} className="absolute inset-0 -z-10 size-full object-cover opacity-35" alt="" />}
        <div className={cn(styles.frame, "grid grid-cols-[24%_1fr] items-center gap-x-[4%] gap-y-5 py-7 sm:grid-cols-[22%_1fr] md:py-10 lg:py-12")}>
          <div className="sm:row-span-2"><Artwork item={user} eager /></div>
          <div className="min-w-0 self-end">
            <div className={cn(styles.eyebrow, "mb-2", !hasBanner && "text-primary dark:text-ring")}>
              <span className="size-2 rounded-full bg-current" />
              <span>{t(user.is_label ? "label" : "artist")}</span>
              {location && <span>{location}</span>}
            </div>
            <h1 className={cn(name.length < 16 ? "text-[clamp(2rem,7.6vw,7.75rem)]" : "text-[clamp(1.8rem,5.5vw,6rem)]", styles.detailTitle)}>{name}</h1>
            {!user.hide_username_from_profile && <p className="mt-1 text-sm opacity-70 md:text-base">@{user.username}</p>}
          </div>
          <div className="col-span-2 min-w-0 space-y-4 self-start sm:col-span-1">
            {user.bio && pathname !== aboutPath && (
              <Link to={aboutPath} className="line-clamp-2 max-w-3xl whitespace-pre-line leading-snug [overflow-wrap:anywhere] hover:underline">
                {user.bio}
              </Link>
            )}
            <dl className="flex flex-wrap gap-x-4 gap-y-2 text-sm md:gap-x-6">
              {stats.map(([key, count]) => (
                <div key={key} className="flex flex-row-reverse items-baseline gap-1.5">
                  <dt className="opacity-75">{key === "followings" ? I18n.t("profile.followings") : t("stats." + key, { count: count || 0 })}</dt>
                  <dd className="font-semibold tabular-nums">{count || 0}</dd>
                </div>
              ))}
            </dl>
            <div className="flex flex-wrap items-center gap-2">
              {owner && <Button asChild className={cn(styles.pill, "h-10 px-4")}>
                <Link to={path + "/settings/profile"}><Pencil />{I18n.t("user_settings.profile.title")}</Link>
              </Button>}
              {!owner && <Button className={cn(styles.pill, "h-10 px-4", user.is_following && "bg-foreground text-background hover:bg-foreground/90")}
                onClick={follow} disabled={busy} aria-pressed={!!user.is_following}>
                {user.is_following ? <Check /> : <Plus />}
                {I18n.t(user.is_following ? "profile.followings" : "profile.follow")}
              </Button>}
              <Button asChild variant="outline" className="h-10 rounded-full bg-transparent shadow-none">
                <Link to={path + "/press-kit"}>{I18n.t("press_kit.title")} <ArrowUpRight /></Link>
              </Button>
              <ShareButton url={path} title={name} />
              {editor}
            </div>
          </div>
        </div>
      </header>
      <nav className="border-y" aria-label={name}>
        <div ref={tabs} className={cn(styles.frame, "relative flex items-center gap-6 overflow-x-auto text-sm font-medium whitespace-nowrap md:gap-9")}>
          {[...menuItems, { name: I18n.t("users.artist_page.bio"), to: aboutPath }].filter(item => !item.hidden).map(item => (
            <NavLink key={item.to} to={item.to} end
              className="border-b-2 border-transparent py-4 text-muted-foreground hover:text-foreground aria-[current=page]:border-primary aria-[current=page]:text-foreground">
              {item.name}
            </NavLink>
          ))}
        </div>
      </nav>
      <div className="min-h-64 @container/profile"><Outlet context={context} /></div>
    </main>
  )
}
