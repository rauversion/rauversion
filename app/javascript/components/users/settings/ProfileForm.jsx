import React, { useState } from "react"
import { useNavigate, useOutletContext } from "react-router-dom"
import { FormProvider, useForm, useWatch } from "react-hook-form"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import useAuthStore from "@/stores/authStore"
import { Field, fieldGrid, heading, PublicLink, SaveButton, SettingsHeader, t, Toggle, useSaveSettings } from "./SettingsUI"
import ProfileImage from "./ProfileImage"

function values(user) {
  return {
    username: user.username,
    display_name: user.display_name || "",
    hide_username_from_profile: !!user.hide_username_from_profile,
    bio: user.bio || "",
    first_name: user.first_name || "",
    last_name: user.last_name || "",
    country: user.country || "",
    city: user.city || "",
  }
}

function Identity({ user, onUpload, onUploadingChange, busy }) {
  const [name, username, hidden] = useWatch({ name: ["display_name", "username", "hide_username_from_profile"] })
  return (
    <div className="mb-9 @lg:mb-12">
      <ProfileImage kind="header" urls={user.profile_header_url} disabled={busy} onUploadingChange={onUploadingChange} onSave={id => onUpload("profile_header", id)} />
      <div className="flex items-end gap-5 px-3 @lg:gap-7 @lg:px-7">
        <div className="-mt-10 @lg:-mt-16">
          <ProfileImage id={user.id} urls={user.avatar_url} disabled={busy} onUploadingChange={onUploadingChange} onSave={id => onUpload("avatar", id)} />
        </div>
        <div className="min-w-0 pt-3 @lg:pb-1 @lg:pt-4" aria-live="polite">
          <p className={cn(heading, "truncate leading-tight")}>{name.trim() || username || user.username}</p>
          {!hidden && <p className="truncate text-sm tracking-tight text-muted-foreground @lg:text-base">@{username}</p>}
        </div>
      </div>
    </div>
  )
}

export default function ProfileForm() {
  const { user, updateUser } = useOutletContext()
  const navigate = useNavigate()
  const form = useForm({ defaultValues: values(user) })
  const { isSubmitting, isDirty } = form.formState
  const [uploading, setUploading] = useState(false)
  const save = useSaveSettings("profile")
  const busy = uploading || isSubmitting

  function syncProfile(saved) {
    updateUser(saved)
    const { currentUser, setCurrentUser } = useAuthStore.getState()
    if (currentUser?.id !== saved.id) return
    const { username, avatar_url, display_name, first_name, last_name } = saved
    setCurrentUser({ ...currentUser, username, avatar_url, display_name, first_name, last_name })
  }

  async function submit(fields) {
    const saved = await save(fields, { form })
    if (!saved) return
    syncProfile(saved)
    form.reset(values(saved))
    if (saved.username !== user.username) navigate("/" + saved.username + "/settings/profile", { replace: true })
  }

  async function upload(field, id) {
    if (!id) return
    setUploading(true)
    const saved = await save({ [field]: id })
    if (saved) syncProfile(saved)
    setUploading(false)
  }

  return (
    <FormProvider {...form}>
      <SettingsHeader section="profile" description={false}
        action={<PublicLink to={"/" + user.username}>{t("profile.view")}</PublicLink>} />
      <Identity user={user} onUpload={upload} onUploadingChange={setUploading} busy={busy} />
      <form onSubmit={form.handleSubmit(submit)}>
        <fieldset className="min-w-0 space-y-7">
          <div className={fieldGrid}>
            <Field name="display_name" label={t("profile.form.display_name.label")} autoComplete="nickname"
              help={t("profile.form.display_name.help")} />
            <Field name="username" label={t("profile.form.username.label")} prefix="@" autoCapitalize="none"
              rules={{ required: t("profile.username_required") }} spellCheck={false} />
          </div>
          <Field name="bio" label={t("profile.form.bio.label")} multiline placeholder={t("profile.form.bio.help")} />
          <div className={fieldGrid}>
            <Field name="first_name" label={t("profile.form.name.first")} autoComplete="given-name" />
            <Field name="last_name" label={t("profile.form.name.last")} autoComplete="family-name" />
            <Field name="city" label={t("profile.form.location.city")} autoComplete="address-level2" />
            <Field name="country" label={t("profile.form.location.country")} autoComplete="country-name" />
          </div>
          <Toggle name="hide_username_from_profile" label={t("profile.form.username.hide")} />
        </fieldset>
        <div className="mt-9 flex flex-wrap justify-end gap-3">
          {isDirty && <Button variant="ghost" type="button" className="h-11 w-full rounded-full @sm:w-auto" disabled={busy}
            onClick={() => form.reset()}>{t("discard")}</Button>}
          <SaveButton busy={busy} />
        </div>
      </form>
    </FormProvider>
  )
}
