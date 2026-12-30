import React from "react"
import { useOutletContext } from "react-router-dom"
import { CheckCircle2, Clock, Copy, Loader2, Mail } from "lucide-react"
import { FormProvider, useForm } from "react-hook-form"
import { post } from "@rails/request.js"
import { Button } from "@/components/ui/button"
import { useToast } from "@/hooks/use-toast"
import { useInfiniteScroll } from "@/hooks/useInfiniteScroll"
import I18n from "@/stores/locales"
import { cn } from "@/lib/utils"
import { icon } from "../../gallery/styles"
import { Field, heading, hint, SaveButton, SettingsHeader, t } from "./SettingsUI"

const text = (key, options) => t("invitations." + key, options)

export default function InvitationsSettings() {
  const { user } = useOutletContext()
  const { toast } = useToast()
  const path = "/" + user.username + "/invitations"
  const { items, setItems, loading, lastElementRef } = useInfiniteScroll(path + ".json")
  const form = useForm({ defaultValues: { email: "", message: "" } })

  async function submit(invitation) {
    try {
      const response = await post(path, { body: JSON.stringify({ invitation }), responseKind: "json" })
      const data = await response.json
      if (!response.ok) {
        form.setError("email", { message: data.error || text("messages.error") })
        return
      }
      setItems(previous => [data.invitation, ...previous])
      form.reset()
      toast({ description: text("messages.success") })
    } catch {
      toast({ description: text("messages.error"), variant: "destructive" })
    }
  }

  async function copy(email) {
    try {
      await navigator.clipboard.writeText(email)
      toast({ description: text("messages.copy_success") })
    } catch {
      toast({ description: text("messages.copy_error"), variant: "destructive" })
    }
  }

  return (
    <>
      <SettingsHeader section="invitations" />
      <FormProvider {...form}>
        <form onSubmit={form.handleSubmit(submit)} className="max-w-xl space-y-6">
          <Field name="email" type="email" label={text("form.email.label")} placeholder={text("form.email.placeholder")} required />
          <Field name="message" label={text("form.message.label")} placeholder={text("form.message.placeholder")} />
          <SaveButton busy={form.formState.isSubmitting}><Mail />{text("buttons.send")}</SaveButton>
        </form>
      </FormProvider>
      <section className="mt-12">
        <h2 className={heading}>{text("sent.title")}</h2>
        <p className={cn(hint, "mt-1")}>{text(items.length ? "sent.subtitle" : "sent.empty")}</p>
        <ul className="mt-4 divide-y">
          {items.map((invitation, index) => {
            const { id, status, email, accepted_at, sent_at } = invitation
            const Status = status === "accepted" ? CheckCircle2 : status === "pending" ? Clock : Mail
            const date = accepted_at || sent_at
            return (
              <li key={id} ref={index === items.length - 1 ? lastElementRef : null} className="flex items-center gap-4 py-4">
                <Status className="size-5 shrink-0 text-muted-foreground" />
                <div className="min-w-0 flex-1">
                  <h3 className="font-medium tracking-tight [overflow-wrap:anywhere]">{email}</h3>
                  <p className={hint}>{text("sent.status." + status, { date: date && new Date(date).toLocaleDateString(I18n.locale) })}</p>
                </div>
                <Button type="button" variant="ghost" size="icon" className={icon} onClick={() => copy(email)}
                  aria-label={text("copy") + " " + email}><Copy /></Button>
              </li>
            )
          })}
        </ul>
        {loading && <Loader2 className="mx-auto motion-safe:animate-spin" aria-label={t("loading")} />}
      </section>
    </>
  )
}
