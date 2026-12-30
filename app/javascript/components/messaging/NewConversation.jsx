import React, { useState } from "react"
import { useNavigate } from "react-router-dom"
import { useQueryClient } from "@tanstack/react-query"
import { Controller, useForm } from "react-hook-form"
import Select from "react-select/async"
import { get } from "@rails/request.js"
import { ArrowUpRight, Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { cn } from "@/lib/utils"
import { getUserDisplayName } from "@/utils/userDisplayName"
import * as styles from "../gallery/styles"
import { Back, detailColumn, Portrait, t, title } from "./MessagingUI"
import { createThread } from "./useConversations"

const underline = "border-b border-foreground/30 focus-within:border-primary dark:focus-within:border-ring"

function Recipients({ field, userId, invalid, disabled }) {
  const [failed, setFailed] = useState(false)

  async function loadOptions(input) {
    const q = input.trim().replace(/^@/, "")
    if (q.length < 2) return []
    setFailed(false)
    try {
      const response = await get("/artists.json", { query: { q }, responseKind: "json" })
      if (!response.ok) throw new Error()
      const { collection } = await response.json
      return collection.filter(user => user.id !== userId).map(user => ({
        value: user.id, label: getUserDisplayName(user), user,
      }))
    } catch {
      setFailed(true)
      return []
    }
  }

  return (
    <Select {...field} isMulti unstyled inputId="recipients" aria-invalid={invalid}
      isDisabled={disabled} loadOptions={loadOptions} placeholder={t("placeholders.participants")}
      components={{ DropdownIndicator: null, IndicatorSeparator: null }}
      loadingMessage={() => t("searching")}
      noOptionsMessage={({ inputValue }) => inputValue.trim().replace(/^@/, "").length < 2 ?
        t("search_hint") : t(failed ? "load_error" : "no_participants_found")}
      classNames={{
        control: () => cn(underline, "py-3"),
        valueContainer: () => "gap-2",
        placeholder: () => "text-muted-foreground",
        menu: () => "mt-1 rounded-lg bg-popover p-1 text-popover-foreground shadow-lg",
        option: ({ isFocused }) => cn("rounded-md p-2", isFocused && "bg-muted"),
        multiValue: () => "gap-1 rounded-full bg-muted py-1 pl-1.5 pr-2 text-sm",
        multiValueRemove: () => "rounded-full p-1 hover:bg-background",
        noOptionsMessage: () => "p-4 text-sm text-muted-foreground",
        loadingMessage: () => "p-4 text-sm text-muted-foreground",
      }}
      formatOptionLabel={({ user, label }, { context }) => (
        <div className="flex min-w-0 items-center gap-2">
          <Portrait user={user} className={context === "menu" ? "size-9" : "size-6 rounded-full"} />
          <span className="truncate font-medium tracking-tight">{label}</span>
          {context === "menu" && label !== user.username && <span className="truncate text-sm text-muted-foreground">@{user.username}</span>}
        </div>
      )}
    />
  )
}

export default function NewConversation({ userId }) {
  const navigate = useNavigate()
  const client = useQueryClient()
  const { register, handleSubmit, control, setError, formState: { isSubmitting, errors } } = useForm({
    defaultValues: { participants: [], subject: "", message: "" },
  })

  async function onSubmit(data) {
    try {
      const thread = await createThread(client, userId, data)
      navigate("/conversations/" + thread.id, { replace: true })
    } catch {
      setError("root", { message: t("notifications.error.create") })
    }
  }

  return (
    <section className={cn(detailColumn, "overflow-y-auto")}>
      <div className="flex items-center gap-2">
        <Back always />
        <h2 className={title}>{t("new_message")}</h2>
      </div>
      <form className="mt-8 w-full max-w-3xl space-y-7 pb-5 md:mt-12" onSubmit={handleSubmit(onSubmit)}>
        <div>
          <Label className={styles.eyebrow} htmlFor="recipients">{t("to")}</Label>
          <Controller name="participants" control={control} rules={{ required: true }}
            render={({ field }) => <Recipients field={field} userId={userId} invalid={!!errors.participants} disabled={isSubmitting} />} />
          {errors.participants && <p role="alert" className="mt-2 text-sm text-destructive">{t("required_recipients")}</p>}
        </div>
        <div>
          <Label className={styles.eyebrow} htmlFor="subject">{t("subject")}</Label>
          <Input id="subject" {...register("subject", { validate: value => !!value.trim() })}
            className={cn("h-14 rounded-none border-0 px-0 text-lg tracking-tight shadow-none focus-visible:ring-0 md:text-xl", underline)}
            placeholder={t("placeholders.subject")} aria-invalid={!!errors.subject} readOnly={isSubmitting} />
          {errors.subject && <p role="alert" className="mt-2 text-sm text-destructive">{t("required_subject")}</p>}
        </div>
        <div>
          <Label className={styles.eyebrow} htmlFor="message">{t("message")}</Label>
          <Textarea id="message" {...register("message", { validate: value => !!value.trim() })}
            className="mt-3 min-h-[clamp(9rem,24svh,18rem)] resize-y rounded-2xl border-0 bg-muted p-5 shadow-none md:text-base"
            placeholder={t("placeholders.message")} aria-invalid={!!errors.message} readOnly={isSubmitting} />
          {errors.message && <p role="alert" className="mt-2 text-sm text-destructive">{t("required_message")}</p>}
        </div>
        {errors.root && <p role="alert" className="text-sm text-destructive">{errors.root.message}</p>}
        <div className="flex justify-end">
          <Button type="submit" className={styles.pill} disabled={isSubmitting}>
            {t("send")} {isSubmitting ? <Loader2 className="animate-spin" /> : <ArrowUpRight />}
          </Button>
        </div>
      </form>
    </section>
  )
}
