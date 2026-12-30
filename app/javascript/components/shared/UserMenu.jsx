import React from "react"
import { Link, useLocation } from "react-router-dom"
import { ArrowUpRight, Menu, Moon, Search, Sun, Upload } from "lucide-react"
import { Sheet, SheetContent, SheetTitle, SheetTrigger, SheetClose } from "@/components/ui/sheet"
import { Button } from "@/components/ui/button"
import { CartIndicator } from "@/components/cart/CartIndicator"
import { cn } from "@/lib/utils"
import { useThemeStore } from "@/stores/theme"
import useAuthStore from "@/stores/authStore"
import I18n, { useLocaleStore } from "@/stores/locales"
import * as galleryStyles from "../gallery/styles"
import { MusicLibraryTrigger } from "./MusicLibrary"
import AccountMenu, { LanguageButtons, LanguageMenu } from "./AccountMenu"
import { catalogSections, DesktopNavigation, MobileSection } from "./CatalogNavigation"

function TenantBrand({ gallery }) {
  const tenant = useAuthStore((state) => state.tenant);

  if (gallery) {
    return (
      <span className="flex items-center gap-1.5 text-[21px] max-[380px]:text-[18px] leading-none font-bold lowercase tracking-[-.07em] sm:text-[26px]">
        {tenant?.logo_url ? <img className="max-h-9 max-w-24 object-contain" src={tenant.logo_url} alt="" /> : (
          <span className="flex h-[1.16em] w-[1.37em] items-center gap-[5.2%] text-primary dark:text-ring" aria-hidden="true">
            {[15, 36, 62, 36, 100, 66, 43, 32, 15].map((height, i) => <i key={i} className="flex-1 rounded-full bg-current" style={{ height: height + "%" }} />)}
          </span>
        )}
        {tenant?.name || window.ENV.APP_NAME}
      </span>
    )
  }

  return (
    <>
      <img
        src={tenant?.logo_url || "/logo.png"}
        className="h-8 sm:h-12 w-auto max-w-40 object-contain"
        alt={tenant?.name ? `${tenant.name} logo` : "Logo"}
      />
      <span className="hidden md:block">{tenant?.name || window.ENV.APP_NAME}</span>
    </>
  );
}

function CatalogTabs({ currentUser, libraryRail }) {
  const { pathname, search } = useLocation()
  const personal = currentUser && pathname === "/" && new URLSearchParams(search).get("tab") === "following"
  const saved = pathname === "/library/likes"
  return (
    <nav aria-label={I18n.t("menu.home")} className={cn(
      "order-2 flex h-11 w-full gap-6 whitespace-nowrap text-sm font-medium tracking-tight text-muted-foreground",
      "sm:gap-3 md:gap-5 min-[75rem]:order-none min-[75rem]:ml-[2.6%] min-[75rem]:h-full min-[75rem]:w-auto 2xl:gap-6",
      "[&_a]:flex [&_a]:items-center [&_a]:border-b-2 [&_a]:border-transparent [&_a:hover]:text-foreground [&_a[aria-current]]:border-primary [&_a[aria-current]]:text-foreground"
    )}>
      <Link to="/" aria-current={!personal && pathname === "/" ? "page" : undefined}>{I18n.t("gallery.explore")}</Link>
      <Link to="/library/likes" aria-current={saved ? "page" : undefined}>{I18n.t("gallery.saved")}</Link>
      {currentUser && <Link to="/?tab=following" aria-current={personal ? "page" : undefined}>{I18n.t("gallery.for_you")}</Link>}
      {currentUser && !libraryRail && <div className="ml-auto self-center text-foreground"><MusicLibraryTrigger /></div>}
    </nav>
  )
}

function AuthLinks({ gallery }) {
  return (
    <div className="flex items-center gap-2 whitespace-nowrap text-sm font-medium tracking-tight">
      <a href="/users/sign_in" className="px-2 py-2 hover:underline">{I18n.t("menu.log_in")}</a>
      <a href="/users/sign_up" className={cn("bg-primary px-4 py-2 text-primary-foreground hover:bg-primary/90", gallery ? "rounded-full" : "rounded-md")}>
        {I18n.t("menu.register")}
      </a>
    </div>
  )
}

function ThemeButton({ gallery }) {
  const { isDarkMode, toggleDarkMode } = useThemeStore()
  return (
    <Button variant="ghost" size="icon" type="button" onClick={toggleDarkMode} aria-label={I18n.t("gallery.theme")}
      className={gallery ? cn(galleryStyles.icon, "max-[380px]:hidden") : "hidden lg:inline-flex"}>
      {isDarkMode ? <Sun /> : <Moon />}
    </Button>
  )
}

function MobileNavigation({ sections, gallery, guest, signedIn, alwaysVisible }) {
  const { isDarkMode, toggleDarkMode } = useThemeStore()
  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button variant="ghost" size="icon" className={cn(galleryStyles.icon, !alwaysVisible && (gallery ? "sm:hidden" : "lg:hidden"))} aria-label={I18n.t("gallery.menu")}>
          <Menu />
        </Button>
      </SheetTrigger>
      <SheetContent side={gallery ? "right" : "left"} aria-describedby={undefined}
        className={cn("flex flex-col gap-0 p-0 text-foreground", gallery
          ? "w-full border-0 sm:max-w-[420px] [&>button]:right-5 [&>button]:top-4 [&>button]:p-2 [&>button>svg]:size-5"
          : "w-[min(350px,100%)]")}>
        <SheetTitle className="flex h-[68px] shrink-0 items-center px-6">
          <SheetClose asChild><Link to="/"><TenantBrand gallery={gallery} /></Link></SheetClose>
        </SheetTitle>
        <div className={cn("min-h-0 flex-1 overflow-y-auto overscroll-contain pb-8", gallery && "px-6")}>
          <nav aria-label={I18n.t("gallery.catalog")} className={gallery ? "py-3" : ""}>
            {sections.map(section => <MobileSection key={section.key} section={section} gallery={gallery} />)}
            {gallery && (
              <SheetClose asChild>
                <Link className="flex items-center justify-between py-3 text-3xl font-semibold leading-tight tracking-[-.045em] hover:text-primary" to="/courses">
                  {I18n.t("courses.admin_page.courses")} <ArrowUpRight className="size-6" />
                </Link>
              </SheetClose>
            )}
          </nav>
          <div className={cn("mt-4 flex flex-wrap items-center gap-3", !gallery && "px-4")}>
            {signedIn && <SheetClose asChild>
              <Button asChild className="rounded-full shadow-none"><Link to="/tracks/new"><Upload />{I18n.t("menu.upload")}</Link></Button>
            </SheetClose>}
            {guest && <AuthLinks gallery={gallery} />}
          </div>
          <div className={cn("mt-6 flex items-center justify-between", !gallery && "px-4")}>
            <LanguageButtons />
            <Button variant="ghost" size="icon" className="rounded-full" type="button" onClick={toggleDarkMode} aria-label={I18n.t("gallery.theme")}>
              {isDarkMode ? <Sun /> : <Moon />}
            </Button>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  )
}

export default function UserMenu({ gallery = false, libraryRail = false }) {
  const { currentUser, labelUser, loading } = useAuthStore()
  const { pathname } = useLocation()
  const locale = useLocaleStore(state => state.currentLocale)
  const guest = !currentUser && !loading
  const sections = catalogSections(gallery)
  const podcast = /^\/[^/]+\/podcasts(\/|$)/.test(pathname)

  return (
    <>
      {labelUser && currentUser && (
        <div className={cn("px-4 py-1 text-center text-xs", gallery ? "bg-primary text-primary-foreground" : "bg-purple-600 text-white")}>
          {I18n.t("menu.acting_on_behalf")}{" "}
          <Link to={"/" + currentUser.username} className="font-bold hover:underline">{currentUser.username}</Link>{" "}
          <a href="/account_connections/impersonate" className="font-bold underline">
            {I18n.t("menu.back_to_label", { username: labelUser.username })}
          </a>
        </div>
      )}
      <header lang={locale} className={gallery ? "relative border-b bg-background text-foreground" : "border-b border-b-secondary"}>
        <div className={cn("flex items-center", gallery
          ? cn(galleryStyles.frame, "flex-wrap pt-2 sm:grid sm:grid-cols-[auto_1fr] min-[75rem]:flex min-[75rem]:h-[72px] min-[75rem]:flex-nowrap min-[75rem]:pt-0")
          : "mx-auto h-16 max-w-7xl px-4 lg:px-8")}>
          <Link to="/" className="flex shrink-0 items-center gap-3 text-sm font-extrabold sm:text-2xl">
            <TenantBrand gallery={gallery} />
          </Link>
          {gallery && <CatalogTabs currentUser={currentUser} libraryRail={libraryRail} />}
          {!podcast && <DesktopNavigation gallery={gallery} sections={sections} />}
          <div className={cn("ml-auto flex items-center", gallery && !podcast && "min-[75rem]:ml-0", gallery
            ? "gap-0.5 max-[420px]:[&_button]:size-8 max-[420px]:[&_a]:size-8 sm:h-12 2xl:gap-2"
            : "gap-2 lg:gap-4")}>
            <Button asChild variant="ghost" size="icon" className={galleryStyles.icon}>
              <Link to="/search" aria-label={I18n.t("gallery.search")}><Search /></Link>
            </Button>
            <CartIndicator />
            <ThemeButton gallery={gallery} />
            {currentUser && (
              <>
                <Link to="/tracks/new" className={cn("mx-2 hidden items-center whitespace-nowrap text-sm font-medium tracking-tight hover:underline", gallery ? "sm:flex" : "lg:flex")}>
                  {I18n.t("menu.upload")}
                </Link>
                <AccountMenu user={currentUser} gallery={gallery} />
              </>
            )}
            {guest && (
              <div className={cn("hidden items-center gap-1", gallery ? "sm:flex" : "lg:flex")}>
                {gallery && <LanguageMenu />}
                <AuthLinks gallery={gallery} />
              </div>
            )}
            <MobileNavigation key={pathname} gallery={gallery} sections={sections} guest={guest} signedIn={!!currentUser} alwaysVisible={gallery && podcast} />
          </div>
        </div>
      </header>
    </>
  )
}
