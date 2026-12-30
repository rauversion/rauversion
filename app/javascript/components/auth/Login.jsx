import React from "react"
import { useForm } from "react-hook-form"
import { Link, useNavigate } from "react-router-dom"
import { post } from "@rails/request.js"
import { useToast } from "@/hooks/use-toast"
import { clearSignInReturnPath, safeSignInReturnPath } from "@/lib/sign-in-return-path"
import useAuthStore from "@/stores/authStore"
import AuthPage, { AccountSwitch, linkStyle, SocialLogin, t, useAuthDestination } from "./AuthPage"
import { AuthField, AuthForm, EmailField } from "./AuthForm"

export default function Login() {
  const { path, query } = useAuthDestination()
  const { initAuth, updateCsrfToken } = useAuthStore()
  const form = useForm()
  const navigate = useNavigate()
  const { toast } = useToast()

  async function signIn(user) {
    try {
      const response = await post("/users/sign_in", {
        responseKind: "json",
        body: JSON.stringify({ user, return_to: path === "/" ? undefined : path }),
      })
      const token = response.headers.get("X-CSRF-Token")
      if (token) updateCsrfToken(token)

      if (!response.ok) {
        const invalid = [401, 422].includes(response.statusCode)
        form.setError("root", { message: t(invalid ? "toast.error.invalid_credentials" : "toast.error.generic") })
        return
      }

      const result = await response.json
      await initAuth()
      clearSignInReturnPath()
      toast({ title: t("toast.success.title"), description: t("toast.success.message") })
      navigate(safeSignInReturnPath(result.redirect_to) || path, { replace: true })
    } catch {
      form.setError("root", { message: t("toast.error.generic") })
    }
  }

  return (
    <AuthPage variant="login" title={t("sign_in")} subtitle={<AccountSwitch />}>
      <AuthForm id="sign-in-form" form={form} onSubmit={signIn} submit={t("sign_in")} pending={t("signing_in")}>
        <EmailField login />
        <AuthField name="password" type="password" autoComplete="current-password" label={t("password.label")}
          rules={{ required: t("password.required") }}
          action={<Link className={linkStyle} to={"/forgot-password" + query}>{t("forgot_pass")}</Link>} />
      </AuthForm>
      <SocialLogin />
    </AuthPage>
  )
}
