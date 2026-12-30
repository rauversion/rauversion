import React from "react"
import { useOutletContext } from "react-router-dom"
import { Signal } from "lucide-react"
import { FormProvider, useForm } from "react-hook-form"
import { Field, hint, PublicLink, SaveButton, SettingsHeader, t, useSaveSettings } from "./SettingsUI"

function metadataUrl(streamUrl) {
  try {
    return new URL("status-json.xsl", streamUrl).toString()
  } catch {
    return "https://your-icecast-host/status-json.xsl"
  }
}

export default function RadioSettings() {
  const { user, updateUser } = useOutletContext()
  const form = useForm({ defaultValues: { radio_stream_url: user.radio_stream_url || "" } })
  const save = useSaveSettings("radio")

  async function submit({ radio_stream_url }) {
    const saved = await save({ radio_stream_url: radio_stream_url.trim() }, { form })
    if (saved) {
      updateUser({ radio_stream_url: saved.radio_stream_url })
      form.reset({ radio_stream_url: saved.radio_stream_url || "" })
    }
  }

  return (
    <FormProvider {...form}>
      <SettingsHeader section="radio" action={user.radio_stream_url &&
        <PublicLink to={"/" + user.username + "/radio"}>{t("radio.buttons.view")}</PublicLink>} />
      <form onSubmit={form.handleSubmit(submit)} className="max-w-2xl space-y-7">
        <Field name="radio_stream_url" label={t("radio.form.stream_url.label")} type="url" inputMode="url"
          placeholder="http://radio.example.com:8000/live.mp3" help={t("radio.form.stream_url.help")} />
        <div className="flex gap-4 bg-muted p-5">
          <Signal className="shrink-0 text-primary dark:text-ring" />
          <div className="min-w-0">
            <h2 className="mb-1 font-semibold tracking-tight">{t("radio.metadata.title")}</h2>
            <p className={hint}>{t("radio.metadata.description")}</p>
            <code className="mt-3 block text-xs [overflow-wrap:anywhere]">{metadataUrl(form.watch("radio_stream_url"))}</code>
          </div>
        </div>
        <p className={hint}>{t("radio.disable_help")}</p>
        <SaveButton busy={form.formState.isSubmitting}>{t("radio.buttons.save")}</SaveButton>
      </form>
    </FormProvider>
  )
}
