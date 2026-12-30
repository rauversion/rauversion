import React, { useEffect, useState } from "react"
import { useForm } from "react-hook-form"
import { useNavigate } from "react-router-dom"
import { useQuery } from "@tanstack/react-query"
import { get, post } from "@rails/request.js"
import { Check } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useToast } from "@/hooks/use-toast"
import { clearSignInReturnPath } from "@/lib/sign-in-return-path"
import { cn } from "@/lib/utils"
import useAuthStore from "@/stores/authStore"
import AuthPage, { AccountSwitch, linkStyle, SocialLogin, t, useAuthDestination } from "./AuthPage"
import { AuthField, AuthForm, EmailField, NewPasswordFields } from "./AuthForm"
import ConfirmationMessage from "./ConfirmationMessage"

const steps = ["email", "username", "password"]

function RegistrationSteps({ step }) {
  return (
    <ol className="mb-7 flex gap-3" aria-label={t("register.title")}>
      {steps.map((name, index) => (
        <li key={name} aria-current={index === step ? "step" : undefined} className={cn(
          "flex flex-1 items-center gap-1.5 border-t-2 pt-2 text-xs font-medium tracking-tight sm:text-sm",
          index <= step ? "border-primary text-primary dark:text-ring" : "text-muted-foreground"
        )}>
          {index < step ? <Check className="size-3.5" /> : <span className="font-mono text-[11px]">0{index + 1}</span>}
          {t("access.steps." + name)}
        </li>
      ))}
    </ol>
  )
}

export default function Register() {
  const [step, setStep] = useState(0)
  const [confirmEmail, setConfirmEmail] = useState("")
  const form = useForm()
  const { setValue, setFocus, getValues } = form
  const { path } = useAuthDestination()
  const navigate = useNavigate()
  const { toast } = useToast()
  const initAuth = useAuthStore(state => state.initAuth)
  const last = step === steps.length - 1

  const { data, isError, refetch } = useQuery({
    queryKey: ["registration-form", window.ENV.TENANT_ID],
    staleTime: Infinity,
    gcTime: 0,
    retry: 1,
    queryFn: async ({ signal }) => {
      const response = await get("/users/sign_up", { responseKind: "json", signal })
      if (!response.ok) throw new Error("Registration form unavailable")
      return response.json
    },
  })

  useEffect(() => {
    if (!data?.user?.username) return
    for (const field of ["email", "username"]) {
      if (!getValues(field)) setValue(field, data.user[field])
    }
  }, [data, getValues, setValue])

  useEffect(() => {
    if (step > 0) setFocus(steps[step])
  }, [step, setFocus])

  async function submit(fields) {
    if (!last) {
      setStep(step + 1)
      return
    }

    try {
      const response = await post("/users", {
        responseKind: "json",
        body: JSON.stringify({ user: { ...fields, spinner: data.invisible_captcha.spinner } }),
      })
      const result = await response.json
      if (result.error === "unconfirmed") {
        setConfirmEmail(fields.email)
      } else if (response.ok) {
        await initAuth()
        clearSignInReturnPath()
        toast({ title: t("register.toast.success.title"), description: t("register.toast.success.message") })
        navigate(path, { replace: true })
      } else {
        form.setError("root", { message: result.errors?.join(", ") || t("register.toast.error.generic") })
      }
    } catch {
      form.setError("root", { message: t("register.toast.error.generic") })
    }
  }

  if (confirmEmail) return <ConfirmationMessage email={confirmEmail} />

  return (
    <AuthPage variant="register" title={t("register.title")} subtitle={<AccountSwitch register />}>
      <RegistrationSteps step={step} />
      <AuthForm form={form} onSubmit={submit} disabled={last && !data}
        back={step > 0 ? () => { form.clearErrors(); setStep(step - 1) } : undefined}
        submit={t(last ? "register.navigation.complete" : "register.navigation.next")}
        pending={last ? t("register.progress.creating") : undefined}>
        {data?.invisible_captcha?.field_name && (
          <input {...form.register(data.invisible_captcha.field_name)} type="text" aria-hidden="true" tabIndex={-1}
            autoComplete="off" className="absolute size-px opacity-0 pointer-events-none" />
        )}
        {step === 0 && <EmailField />}
        {step === 1 && (
          <AuthField name="username" label={t("register.steps.username.label")} autoComplete="username"
            spellCheck={false} autoCapitalize="none" hint={t("access.username_hint")}
            rules={{
              required: t("register.steps.username.required"),
              pattern: { value: /^[a-zA-Z0-9_-]+$/, message: t("register.steps.username.pattern") },
              minLength: { value: 3, message: t("register.steps.username.min_length") },
            }} />
        )}
        {last && <NewPasswordFields minimum={data?.minimum_password_length} />}
        {isError && (
          <p role="alert" className="text-sm">
            {t("access.form_error")}{" "}
            <Button type="button" variant="link" className={cn(linkStyle, "h-auto p-0")} onClick={() => refetch()}>
              {t("access.retry")}
            </Button>
          </p>
        )}
      </AuthForm>
      <SocialLogin register />
    </AuthPage>
  )
}
