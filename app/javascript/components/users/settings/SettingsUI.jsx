import React from "react"
import { Link, useOutletContext } from "react-router-dom"
import { ArrowUpRight, Loader2 } from "lucide-react"
import { patch } from "@rails/request.js"
import { Controller, useFormContext } from "react-hook-form"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { useToast } from "@/hooks/use-toast"
import { cn } from "@/lib/utils"
import I18n from "@/stores/locales"
import * as styles from "../../gallery/styles"

export const t = (key, options) => I18n.t("user_settings." + key, options)
export const fieldGrid = "grid gap-x-8 gap-y-6 @lg:grid-cols-2"
export const heading = "text-2xl font-semibold tracking-[-.045em] @lg:text-3xl"
export const hint = "text-sm leading-snug tracking-tight text-muted-foreground"
export const underline = "h-11 min-w-0 rounded-none border-x-0 border-t-0 border-foreground/35 px-0 text-base tracking-tight shadow-none focus:border-primary focus:ring-0 focus-visible:ring-0 md:text-base dark:focus:border-ring aria-invalid:border-destructive"

export function SettingsHeader({ section, action, description = true }) {
  return (
    <header className="mb-7 @lg:mb-9">
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
        <h1 className={cn("text-[clamp(2.5rem,7.7cqw,4.25rem)]", styles.detailTitle)}>{t(section + ".title")}</h1>
        {action}
      </div>
      {description && <p className="mt-3 max-w-xl text-pretty leading-snug tracking-tight text-muted-foreground">{t(section + ".subtitle")}</p>}
    </header>
  )
}

export function PublicLink({ to, children }) {
  return (
    <Link to={to} className="inline-flex min-h-10 items-center gap-1 text-sm font-medium tracking-tight text-primary hover:underline dark:text-ring">
      {children}<ArrowUpRight className="size-4" />
    </Link>
  )
}

export function SaveButton({ busy, children = t("save"), ...props }) {
  return (
    <Button type="submit" className={cn(styles.pill, "w-full @sm:w-auto")} disabled={busy} {...props}>
      {busy && <Loader2 className="motion-safe:animate-spin" />}{children}
    </Button>
  )
}

export function Field({ name, label, multiline, help, prefix, rules, ...props }) {
  const { register, getFieldState, formState } = useFormContext()
  const { error } = getFieldState(name, formState)
  const Control = multiline ? Textarea : Input
  return (
    <div className="min-w-0">
      <Label htmlFor={name} className="block tracking-tight">{label}</Label>
      <div className="flex items-center">
        {prefix && <span aria-hidden className="flex h-11 items-center border-b border-foreground/35 pr-1 text-muted-foreground">{prefix}</span>}
        <Control {...register(name, rules)} id={name} readOnly={formState.isSubmitting} aria-invalid={!!error}
          aria-describedby={error || help ? name + "-hint" : undefined}
          className={cn(underline, multiline && "min-h-24 resize-y pt-3")} {...props} />
      </div>
      {(error || help) && <p id={name + "-hint"} role={error ? "alert" : undefined}
        className={cn(hint, "mt-2", error && "text-destructive dark:text-red-400")}>{error?.message || help}</p>}
    </div>
  )
}

export function Toggle({ name, label, help }) {
  const { formState } = useFormContext()
  return (
    <div className="flex items-center justify-between gap-5">
      <div>
        <Label htmlFor={name} className="cursor-pointer text-base leading-tight tracking-tight">{label}</Label>
        {help && <p className={cn(hint, "mt-1")}>{help}</p>}
      </div>
      <Controller name={name} render={({ field }) => (
        <Switch id={name} checked={field.value} onCheckedChange={field.onChange} ref={field.ref} disabled={formState.isSubmitting} />
      )} />
    </div>
  )
}

export function useSaveSettings(section) {
  const { user } = useOutletContext()
  const { toast } = useToast()
  return async function save(changes, { form, quiet = false } = {}) {
    try {
      const response = await patch("/" + user.username + "/settings/" + section + ".json", {
        responseKind: "json", body: JSON.stringify({ user: changes }),
      })
      const data = await response.json
      if (response.ok) {
        if (!quiet) toast({ description: t(section + ".messages.success") })
        return data.user
      }
      if (form && data.errors) {
        let focused = false
        for (const [key, messages] of Object.entries(data.errors)) {
          const name = key.replace(/^podcaster_info\./, "")
          if (form.getValues(name) === undefined) continue
          form.setError(name, { message: [messages].flat().join(", ") }, { shouldFocus: !focused })
          focused = true
        }
        if (focused) return null
      }
    } catch {
      // Failed requests and rejected edits both leave the draft in the form.
    }
    toast({ description: t(section + ".messages.error"), variant: "destructive" })
    return null
  }
}
