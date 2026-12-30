import React, { useEffect } from "react"
import { Link, useLocation } from "react-router-dom"
import { ArrowLeft, ArrowUpRight } from "lucide-react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { signInReturnPath } from "@/lib/sign-in-return-path"
import useAudioStore from "@/stores/audioStore"
import useAuthStore from "@/stores/authStore"
import I18n from "@/stores/locales"
import Artwork from "../gallery/Artwork"
import * as styles from "../gallery/styles"
import { DiscordIcon, GoogleIcon } from "./SocialIcons"

export const t = (key, params) => I18n.t("sessions." + key, params)
export const linkStyle = "font-medium text-primary hover:underline dark:text-ring"

export function useAuthDestination() {
  const path = signInReturnPath(useLocation())
  return { path, query: path === "/" ? "" : "?return_to=" + encodeURIComponent(path) }
}

export function AuthFrame({ children }) {
  const hasPlayer = useAudioStore(state => Boolean(state.currentTrackId))
  return <div className={cn("flex min-h-svh flex-col", (hasPlayer || !window.ENV.TENANT_CENTRAL) && "pb-24")}>{children}</div>
}

const covers = {
  login: { id: 0, background: "bg-primary" },
  register: { id: 5, background: "bg-[#ffafd9]" },
  password: { id: 6, background: "bg-[#d3ff55]" },
  confirmation: { id: 3, background: "bg-[#ff7147]" },
}

function AuthArtwork({ variant }) {
  const cover = covers[variant]
  return (
    <div aria-hidden="true" className={cn("relative isolate grid h-[clamp(5rem,16svh,10rem)] place-items-center overflow-hidden md:h-auto", cover.background)}>
      <div className="gallery-vinyl absolute mr-[18%] aspect-square w-[min(56%,18rem)] -rotate-[9deg] md:mr-[20%] md:w-[min(62%,57svh,36rem)]">
        <Artwork item={cover} className="relative rounded-none shadow-[0_1px_3px_#0004,0_14px_30px_-7px_#0005]" />
        <span className="absolute inset-y-0 left-0 w-[1.5%] bg-black/10 shadow-[1px_0_1px_#fff3]" />
      </div>
    </div>
  )
}

export default function AuthPage({ variant, title, subtitle, children }) {
  const site = useAuthStore(state => state.tenant?.name) || window.ENV.APP_NAME
  useEffect(() => {
    const previous = document.title
    document.title = [title, site].filter(Boolean).join(" | ")
    return () => { document.title = previous }
  }, [title, site])

  return (
    <main className="grid flex-1 grid-rows-[auto_1fr] bg-background text-foreground md:grid-cols-[44%_56%] md:grid-rows-1 lg:grid-cols-2">
      <AuthArtwork variant={variant} />
      <section className="flex items-center px-[6%] py-8 md:px-[10%] md:py-10">
        <div className="mx-auto w-full min-w-0 max-w-[27rem]">
          <h1 className={cn("text-[clamp(2.5rem,9vw,3.5rem)] md:text-[clamp(2.7rem,4.65vw,4rem)]", styles.detailTitle)}>{title}</h1>
          {subtitle && <div className="mt-3 text-pretty text-base leading-snug tracking-tight text-muted-foreground">{subtitle}</div>}
          <div className="mt-8">{children}</div>
        </div>
      </section>
    </main>
  )
}

export function BackToLogin() {
  const { query } = useAuthDestination()
  return (
    <Link to={"/users/sign_in" + query} className="mt-7 inline-flex items-center gap-2 text-sm font-medium tracking-tight hover:underline">
      <ArrowLeft className="size-4" /> {t("access.back_to_login")}
    </Link>
  )
}

export function AccountSwitch({ register = false }) {
  const { query } = useAuthDestination()
  return (
    <p>
      {t(register ? "register.have_account" : "no_account")}{" "}
      <Link to={(register ? "/users/sign_in" : "/users/sign_up") + query} className={cn(linkStyle, "inline-flex items-center gap-0.5")}>
        {t(register ? "register.login_link" : "register_link")}<ArrowUpRight className="size-4" />
      </Link>
    </p>
  )
}

const providers = [
  { id: "google_oauth2", name: "Google", label: "google", Icon: GoogleIcon },
  { id: "discord", name: "Discord", label: "discord", Icon: DiscordIcon },
]

export function SocialLogin({ register = false }) {
  const { query } = useAuthDestination()
  const token = document.querySelector('meta[name="csrf-token"]')?.content
  return (
    <div className="mt-6">
      <p className={cn(styles.mono, "mb-3 text-center uppercase text-muted-foreground")}>
        {t(register ? "register.social.or_register" : "or_continue_with")}
      </p>
      <div className="grid grid-cols-2 gap-3">
        {providers.map(({ id, name, label, Icon }) => (
          <form key={id} action={"/users/oauth/" + id + query} method="post">
            <input type="hidden" name="authenticity_token" value={token} />
            <Button type="submit" variant="secondary" aria-label={t(register ? "register.social." + label : label)}
              className="h-12 w-full rounded-full text-base font-medium tracking-tight shadow-none hover:bg-accent hover:text-accent-foreground [&_svg]:size-5">
              <Icon />{name}
            </Button>
          </form>
        ))}
      </div>
    </div>
  )
}
