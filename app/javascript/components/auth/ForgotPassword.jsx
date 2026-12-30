import React, { useState } from "react"
import { useForm } from "react-hook-form"
import { useLocation } from "react-router-dom"
import { post } from "@rails/request.js"
import AuthPage, { BackToLogin, t } from "./AuthPage"
import { AuthForm, EmailField } from "./AuthForm"
import ConfirmationMessage from "./ConfirmationMessage"

export default function ForgotPassword({ confirmation = false }) {
  const { state, pathname } = useLocation()
  const [sentTo, setSentTo] = useState("")
  const form = useForm({ defaultValues: { email: state?.email || "" } })
  const invalidConfirmation = pathname === "/users/confirmation"

  async function send(user) {
    try {
      const response = await post(confirmation ? "/users/confirmation.json" : "/users/password.json", {
        responseKind: "json", body: JSON.stringify({ user }),
      })
      if (response.ok) {
        setSentTo(user.email)
      } else {
        form.setError("root", { message: t("access.send_error") })
      }
    } catch {
      form.setError("root", { message: t("toast.error.generic") })
    }
  }

  if (sentTo) {
    return <ConfirmationMessage email={sentTo} reset={!confirmation} retry={() => setSentTo("")} />
  }

  return (
    <AuthPage variant={confirmation ? "confirmation" : "password"}
      title={t(confirmation ? "access.resend_title" : "access.forgot_title")}
      subtitle={t(invalidConfirmation ? "access.invalid_confirmation" : confirmation ? "access.resend_hint" : "access.forgot_hint")}>
      <AuthForm form={form} onSubmit={send} submit={t(confirmation ? "access.resend" : "access.send")} pending={t("access.sending")}>
        <EmailField />
      </AuthForm>
      <BackToLogin />
    </AuthPage>
  )
}
