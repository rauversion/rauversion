import React from "react"
import { useOutletContext } from "react-router-dom"
import { put } from "@rails/request.js"
import { useForm } from "react-hook-form"
import { useToast } from "@/hooks/use-toast"
import { AuthField, AuthForm, EmailField, NewPasswordFields } from "../../auth/AuthForm"
import { SettingsHeader, t } from "./SettingsUI"

export default function AccountCredentials({ email = false }) {
  const { user, refetch } = useOutletContext()
  const section = email ? "email" : "security"
  const form = useForm({
    defaultValues: email
      ? { email: user.email, current_password: "" }
      : { current_password: "", password: "", password_confirmation: "" },
  })
  const { toast } = useToast()

  async function submit(fields) {
    if (email && fields.email.trim().toLowerCase() === user.email.toLowerCase()) {
      form.setError("email", { message: t("email.unchanged") }, { shouldFocus: true })
      return
    }
    const error = t(section + ".messages.error")
    try {
      const response = await put("/users.json", {
        responseKind: "json", body: JSON.stringify({ user: fields }),
      })
      if (!response.ok) {
        const { errors } = await response.json
        form.setError("root", { message: errors?.join(", ") || error })
        return
      }
      form.reset()
      toast({ description: t(section + ".messages.success") })
      if (email) await refetch()
    } catch {
      form.setError("root", { message: error })
    }
  }

  return (
    <>
      <SettingsHeader section={section} />
      <div className="max-w-lg">
        {email && user.unconfirmed_email && (
          <p role="status" className="mb-7 bg-accent p-4 text-sm text-accent-foreground [overflow-wrap:anywhere]">
            {t("email.pending", { email: user.unconfirmed_email })}
          </p>
        )}
        <AuthForm form={form} onSubmit={submit} submit={t(section + ".buttons.update")} pending={t("saving")}>
          {email && <EmailField />}
          <AuthField name="current_password" type="password" autoComplete="current-password"
            label={t("security.form.password.label")} rules={{ required: t("security.required") }} />
          {!email && <NewPasswordFields reset minimum={8} />}
        </AuthForm>
      </div>
    </>
  )
}
