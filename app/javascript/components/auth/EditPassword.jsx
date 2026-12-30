import React, { useEffect, useState } from "react"
import { useForm } from "react-hook-form"
import { Link, useNavigate, useSearchParams } from "react-router-dom"
import { get, put } from "@rails/request.js"
import { ArrowRight } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useToast } from "@/hooks/use-toast"
import AuthPage, { BackToLogin, t, useAuthDestination } from "./AuthPage"
import { AuthForm, NewPasswordFields, primaryAction } from "./AuthForm"

export default function EditPassword() {
  const [params] = useSearchParams()
  const token = params.get("reset_password_token")
  const [minimum, setMinimum] = useState(null)
  const [invalid, setInvalid] = useState(false)
  const { query } = useAuthDestination()
  const { toast } = useToast()
  const navigate = useNavigate()
  const form = useForm()

  useEffect(() => {
    if (!token) return
    const controller = new AbortController()
    async function loadMinimum() {
      try {
        const response = await get("/users/password/edit.json", {
          query: { reset_password_token: token }, responseKind: "json", signal: controller.signal,
        })
        if (response.ok) setMinimum((await response.json).reset_password.minimum_password_length)
      } catch {
        // Devise also validates the length when the password is submitted.
      }
    }
    loadMinimum()
    return () => controller.abort()
  }, [token])

  async function update(fields) {
    try {
      const response = await put("/users/password", {
        responseKind: "json",
        body: JSON.stringify({ user: { ...fields, reset_password_token: token } }),
      })
      const result = await response.json
      if (response.ok) {
        toast({ title: t("access.updated"), description: t("access.updated_hint") })
        navigate("/users/sign_in" + query, { replace: true })
      } else if (result.invalid_reset_link) {
        setInvalid(true)
      } else {
        form.setError("root", { message: result.errors?.join(", ") || t("access.update_error") })
      }
    } catch {
      form.setError("root", { message: t("toast.error.generic") })
    }
  }

  if (invalid || !token) {
    return (
      <AuthPage variant="password" title={t("access.invalid_title")} subtitle={t("access.invalid_hint")}>
        <Button asChild className={primaryAction}>
          <Link to={"/forgot-password" + query} replace>{t("access.new_link")} <ArrowRight /></Link>
        </Button>
        <BackToLogin />
      </AuthPage>
    )
  }

  return (
    <AuthPage variant="password" title={t("access.new_password")} subtitle={t("access.new_password_hint")}>
      <AuthForm form={form} onSubmit={update} submit={t("access.update")} pending={t("access.updating")}>
        <NewPasswordFields minimum={minimum} reset />
      </AuthForm>
      <BackToLogin />
    </AuthPage>
  )
}
