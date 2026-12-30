import React from "react"
import { Link } from "react-router-dom"
import {
  Calendar, CalendarClock, CalendarDays, ChartNoAxesColumn, Check, FileText, GraduationCap,
  Languages, LayoutDashboard, LogOut, Mail, MessageSquare, Music, Package, Settings,
  ShoppingCart, Store, Upload, User,
} from "lucide-react"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem, DropdownMenuLabel,
  DropdownMenuPortal, DropdownMenuSeparator, DropdownMenuSub, DropdownMenuSubContent, DropdownMenuSubTrigger, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { cn } from "@/lib/utils"
import useAuthStore from "@/stores/authStore"
import I18n, { useLocaleStore } from "@/stores/locales"
import { getUserDisplayName, getUserInitials } from "@/utils/userDisplayName"
import NotificationBadge from "./NotificationBadge"

const languages = { es: "Español", en: "English" }
const menu = key => I18n.t("menu." + key)
const item = "min-h-10 cursor-pointer gap-3 rounded-[3px] px-3 tracking-tight [&>svg]:text-muted-foreground"
const panel = "rounded-[3px] border-0 p-2 shadow-[0_6px_32px_#0002] dark:ring-1 dark:ring-border"

function LanguageItems() {
  const { currentLocale, setLocale } = useLocaleStore()
  return Object.entries(languages).map(([code, title]) => (
    <DropdownMenuItem key={code} className={item} onSelect={() => setLocale(code)}>
      {title} {code === currentLocale && <Check className="ml-auto" />}
    </DropdownMenuItem>
  ))
}

export function LanguageMenu() {
  const { currentLocale } = useLocaleStore()
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" className="size-10 rounded-full p-0 text-xs uppercase" aria-label={menu("language")}>{currentLocale}</Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className={panel}><LanguageItems /></DropdownMenuContent>
    </DropdownMenu>
  )
}

export function LanguageButtons() {
  const { currentLocale, setLocale } = useLocaleStore()
  return (
    <div className="flex items-center gap-1" role="group" aria-label={menu("language")}>
      <Languages className="mr-1 size-4 text-muted-foreground" />
      {Object.entries(languages).map(([code, title]) => (
        <Button key={code} type="button" variant="ghost" aria-pressed={currentLocale === code}
          className="rounded-full px-3 aria-pressed:bg-primary aria-pressed:text-primary-foreground" onClick={() => setLocale(code)}>
          {title}
        </Button>
      ))}
    </div>
  )
}

export default function AccountMenu({ user, gallery }) {
  const unread = useAuthStore(state => state.unreadMessagesCount)
  const signOut = useAuthStore(state => state.signOut)
  const profile = "/" + user.username
  const twoColumns = gallery && (user.is_creator || user.can_sell_products)
  const groups = [
    [
      [User, user.label ? menu("my_label") : menu("profile"), profile],
      [Settings, menu("settings"), profile + "/settings"],
      [MessageSquare, menu("messages"), "/conversations", unread],
      gallery && user.is_admin && [LayoutDashboard, I18n.t("gallery.navigation.admin"), "/admin"],
    ],
    [
      user.is_creator && [Music, menu("my_music"), profile + "/tracks"],
      user.is_creator && [FileText, menu("my_articles"), "/articles/mine"],
      user.is_creator && [Calendar, menu("my_events"), "/events/mine"],
      user.is_admin && user.can_sell_products && [GraduationCap, menu("my_courses"), "/courses/mine"],
      gallery && user.is_creator && [ChartNoAxesColumn, I18n.t("gallery.navigation.insights"), "/insights"],
      user.can_send_newsletter && [Mail, menu("newsletter"), "/newsletter/contacts"],
    ],
    [
      [ShoppingCart, menu("my_purchases"), "/purchases"],
      user.can_sell_products && [Store, menu("my_sales"), "/sales"],
      user.can_sell_products && [Package, menu("my_products"), profile + "/products"],
      [CalendarClock, menu("service_bookings"), "/service_bookings"],
      [CalendarDays, menu("service_booking_proposals"), "/service_booking_proposals"],
    ],
  ]

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="relative size-10 rounded-full p-0 data-[state=open]:ring-2 data-[state=open]:ring-primary"
          aria-label={I18n.t("gallery.navigation.account", { name: getUserDisplayName(user) })}>
          <Avatar className="size-full">
            <AvatarImage src={user.avatar_url?.small} className="object-cover" alt="" />
            <AvatarFallback>{getUserInitials(user)}</AvatarFallback>
          </Avatar>
          <NotificationBadge count={unread} />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" sideOffset={10} collisionPadding={10}
        className={cn("max-h-[var(--radix-dropdown-menu-content-available-height)] w-[min(18rem,90vw)] overflow-y-auto overscroll-contain",
          gallery && panel, twoColumns && "sm:w-[28rem]")}>
        <DropdownMenuLabel className="px-3 py-2">
          <p className="truncate text-xl font-semibold leading-tight tracking-[-.045em]">{getUserDisplayName(user)}</p>
          <p className="truncate text-xs font-normal text-muted-foreground">{user.email}</p>
        </DropdownMenuLabel>
        <DropdownMenuItem asChild className={cn(item, "text-primary dark:text-ring", gallery ? "sm:hidden" : "lg:hidden")}>
          <Link to="/tracks/new"><Upload />{menu("upload")}</Link>
        </DropdownMenuItem>
        {groups.map((group, index) => group.some(Boolean) && (
          <DropdownMenuGroup key={index} className={twoColumns ? "sm:grid sm:grid-cols-2" : undefined}>
            <DropdownMenuSeparator className="col-span-full" />
            {group.filter(Boolean).map(([Icon, title, href, count]) => (
              <DropdownMenuItem key={href} asChild className={item}>
                <Link to={href}>
                  <Icon />{title}
                  {count > 0 && <span className="ml-auto rounded-full bg-primary px-2 text-xs text-primary-foreground">{count}</span>}
                </Link>
              </DropdownMenuItem>
            ))}
          </DropdownMenuGroup>
        ))}
        <DropdownMenuSeparator />
        <DropdownMenuGroup className={twoColumns ? "sm:grid sm:grid-cols-2" : undefined}>
          <DropdownMenuSub>
            <DropdownMenuSubTrigger className={item}>
              <Languages />{menu("language")}
            </DropdownMenuSubTrigger>
            <DropdownMenuPortal>
              <DropdownMenuSubContent className={cn("min-w-32", gallery && panel)}><LanguageItems /></DropdownMenuSubContent>
            </DropdownMenuPortal>
          </DropdownMenuSub>
          <DropdownMenuItem onSelect={() => signOut()} className={cn(item, "text-destructive focus:text-destructive")}>
            <LogOut />{menu("log_out")}
          </DropdownMenuItem>
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
