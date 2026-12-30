import React, { useState } from "react"
import { useOutletContext } from "react-router-dom"
import { destroy } from "@rails/request.js"
import { ArrowUpRight, Twitch, Video } from "lucide-react"
import { Button } from "@/components/ui/button"
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog"
import { useToast } from "@/hooks/use-toast"
import I18n from "@/stores/locales"
import { cn } from "@/lib/utils"
import { DiscordIcon, GoogleIcon } from "../../auth/SocialIcons"
import { pill } from "../../gallery/styles"
import { SettingsHeader, heading, hint, t } from "./SettingsUI"

const providers = [
  ["google_oauth2", "google", GoogleIcon, "bg-[#d3ff55]"],
  ["zoom", "zoom", Video, "bg-[#88d8ff]"],
  ["discord", "discord", DiscordIcon, "bg-[#ffafd9]"],
  ["twitch", "twitch", Twitch, "bg-[#c7afff]"],
]

export default function IntegrationsSettings() {
  const { user, updateUser } = useOutletContext()
  const { toast } = useToast()
  const [busy, setBusy] = useState(false)
  const token = document.querySelector('meta[name="csrf-token"]')?.content

  async function disconnect(id) {
    setBusy(true)
    try {
      const response = await destroy("/" + user.username + "/integrations/" + id + ".json", { responseKind: "json" })
      if (!response.ok) throw new Error()
      updateUser({ oauth_credentials: user.oauth_credentials.filter(cred => cred.id !== id) })
      toast({ description: t("integrations.removed") })
    } catch {
      toast({ description: t("integrations.remove_error"), variant: "destructive" })
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <SettingsHeader section="integrations" />
      <ul className="divide-y">
        {providers.map(([provider, key, Icon, color]) => {
          const credential = user.oauth_credentials?.find(cred => cred.provider === provider)
          const name = t("integrations.providers." + key + ".name")
          const label = t(credential ? "integrations.buttons.disconnect" : "integrations.buttons.connect")
          return (
            <li key={provider} className="grid grid-cols-[auto_minmax(0,1fr)] gap-4 py-5 @lg:grid-cols-[auto_minmax(0,1fr)_auto] @lg:items-center">
              <div className={cn("grid size-12 place-items-center rounded-[3px] text-black [&_svg]:size-6", color)}><Icon /></div>
              <div>
                <h2 className="text-xl font-semibold leading-tight tracking-[-.04em]">{name}</h2>
                <p className={cn(hint, "mt-1")}>{t("integrations.providers." + key + ".description")}</p>
                {credential && <p className="mt-1 text-xs [overflow-wrap:anywhere]">{t("integrations.connected_with")} {credential.uid}</p>}
              </div>
              <div className="col-start-2 @lg:col-start-auto">
                {credential ? (
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button variant="secondary" disabled={busy} aria-label={label + " " + name}
                        className={cn(pill, "h-10 px-4 text-destructive dark:text-red-400")}>{label}</Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent className="w-[94%] border-0 sm:rounded-[3px]">
                      <AlertDialogHeader>
                        <AlertDialogTitle className={heading}>{label} {name}</AlertDialogTitle>
                        <AlertDialogDescription>{t("integrations.confirm", { name })}</AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel className={pill}>{I18n.t("cancel")}</AlertDialogCancel>
                        <AlertDialogAction className={cn(pill, "bg-destructive hover:bg-destructive/90")} onClick={() => disconnect(credential.id)}>{label}</AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                ) : (
                  <form method="post" action={"/users/oauth/" + provider}>
                    <input type="hidden" name="authenticity_token" value={token} />
                    <Button type="submit" aria-label={label + " " + name} className={cn(pill, "h-10 px-4")}>
                      {label}<ArrowUpRight />
                    </Button>
                  </form>
                )}
              </div>
            </li>
          )
        })}
      </ul>
    </>
  )
}
