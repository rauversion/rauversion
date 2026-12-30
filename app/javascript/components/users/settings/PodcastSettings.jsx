import React, { useState } from "react"
import { useOutletContext } from "react-router-dom"
import { FormProvider, useForm } from "react-hook-form"
import { Field, fieldGrid, heading, hint, PublicLink, SaveButton, SettingsHeader, t, Toggle, useSaveSettings } from "./SettingsUI"
import ProfileImage from "./ProfileImage"

const distribution = {
  spotify_url: "Spotify", apple_podcasts_url: "Apple Podcasts", google_podcasts_url: "Google Podcasts",
  stitcher_url: "Stitcher", overcast_url: "Overcast", pocket_casts_url: "Pocket Casts",
}

export default function PodcastSettings() {
  const { user, refetch } = useOutletContext()
  const info = user.podcaster_info || {}
  const [image, setImage] = useState(null)
  const [uploading, setUploading] = useState(false)
  const save = useSaveSettings("podcast")
  const form = useForm({
    defaultValues: {
      title: info.title || "",
      about: info.about || "",
      description: info.description || "",
      active: !!info.active,
      ...Object.fromEntries(Object.keys(distribution).map(key => [key, info.podcast_links?.[key] || ""])),
    },
  })

  async function submit(fields) {
    const attributes = { ...fields, id: info.id }
    if (image) attributes.avatar = image.id
    const saved = await save({ podcaster_info_attributes: attributes }, { form })
    if (saved) {
      await refetch()
      setImage(null)
    }
  }

  return (
    <FormProvider {...form}>
      <SettingsHeader section="podcast" action={<PublicLink to={"/" + user.username + "/podcasts"}>{t("podcast.buttons.view_site")}</PublicLink>} />
      <form onSubmit={form.handleSubmit(submit)} className="space-y-8">
        <div className="flex items-center gap-5 @lg:gap-8">
          <ProfileImage id={6} kind="podcast" disabled={form.formState.isSubmitting} onUploadingChange={setUploading} urls={image ? { large: image.url } : info.avatar_url}
            onSave={(id, _, url) => setImage({ id, url })} />
          <div className="min-w-0 flex-1">
            <Toggle name="active" label={t("podcast.form.active.label")} />
            {image && <p className={hint} role="status">{t("podcast.pending")}</p>}
          </div>
        </div>
        {["title", "about", "description"].map(name => (
          <Field key={name} name={name} label={t("podcast.form." + name + ".label")} multiline={name !== "title"} required />
        ))}
        <div className="space-y-6">
          <h2 className={heading}>{t("podcast.form.distribution.title")}</h2>
          <div className={fieldGrid}>
            {Object.entries(distribution).map(([name, label]) => (
              <Field key={name} name={name} type="url" label={label} placeholder="https://" />
            ))}
          </div>
        </div>
        <SaveButton busy={uploading || form.formState.isSubmitting} />
      </form>
    </FormProvider>
  )
}
