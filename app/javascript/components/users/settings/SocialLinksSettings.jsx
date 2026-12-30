import React from "react"
import { useOutletContext } from "react-router-dom"
import { Controller, FormProvider, useForm } from "react-hook-form"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Label } from "@/components/ui/label"
import { cn } from "@/lib/utils"
import { Field, fieldGrid, heading, hint, PublicLink, SaveButton, SettingsHeader, t, Toggle, underline, useSaveSettings } from "./SettingsUI"

const text = key => t("social_links." + key)

function Section({ name, children }) {
  return (
    <section className="space-y-6">
      <div>
        <h2 className={heading}>{text(name + ".title")}</h2>
        <p className={cn(hint, "mt-1")}>{text(name + ".subtitle")}</p>
      </div>
      {children}
    </section>
  )
}

export default function SocialLinksSettings() {
  const { user, updateUser } = useOutletContext()
  const settings = user.social_links_settings || {}
  const form = useForm({
    defaultValues: {
      social_title: settings.social_title || "",
      social_description: settings.social_description || "",
      google_analytics_id: settings.google_analytics_id || "",
      facebook_pixel_id: settings.facebook_pixel_id || "",
      email_sign_up: !!settings.email_sign_up,
      sensitive_content: !!settings.sensitive_content,
      age_restriction: settings.age_restriction || "all",
    },
  })
  const save = useSaveSettings("social_links")

  async function submit(fields) {
    if (await save(fields, { form })) updateUser({ social_links_settings: fields })
  }

  return (
    <FormProvider {...form}>
      <SettingsHeader section="social_links" description={false}
        action={<PublicLink to={"/" + user.username + "/links"}>{text("view")}</PublicLink>} />
      <form onSubmit={form.handleSubmit(submit)} className="space-y-10">
        <Section name="seo">
          <Field name="social_title" label={text("seo.form.social_title.label")} placeholder={text("seo.form.social_title.placeholder")} />
          <Field name="social_description" multiline label={text("seo.form.social_description.label")} placeholder={text("seo.form.social_description.placeholder")} />
        </Section>
        <Section name="analytics">
          <div className={fieldGrid}>
            <Field name="google_analytics_id" label={text("analytics.form.google.label")} placeholder={text("analytics.form.google.placeholder")} />
            <Field name="facebook_pixel_id" label={text("analytics.form.facebook.label")} placeholder={text("analytics.form.facebook.placeholder")} />
          </div>
        </Section>
        <Section name="mailing">
          <Toggle name="email_sign_up" label={text("mailing.form.email_signup.label")} help={text("mailing.form.email_signup.description")} />
        </Section>
        <Section name="content">
          <Toggle name="sensitive_content" label={text("content.form.sensitive.label")} help={text("content.form.sensitive.description")} />
          <div className="max-w-sm">
            <Label htmlFor="age_restriction">{text("content.form.age.label")}</Label>
            <Controller name="age_restriction" render={({ field }) => (
              <Select value={field.value} onValueChange={field.onChange}>
                <SelectTrigger id="age_restriction" className={underline}><SelectValue /></SelectTrigger>
                <SelectContent>
                  {["all", "13", "16", "18", "21"].map(age => (
                    <SelectItem key={age} value={age}>{text("content.form.age.options." + age)}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )} />
          </div>
        </Section>
        <SaveButton busy={form.formState.isSubmitting} />
      </form>
    </FormProvider>
  )
}
