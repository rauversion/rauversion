import React, { useState } from "react"
import { FormProvider, useFormContext } from "react-hook-form"
import { ArrowLeft, ArrowRight, Eye, EyeOff, Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { cn } from "@/lib/utils"
import { t } from "./AuthPage"

export const primaryAction = "h-12 w-full rounded-full px-5 text-base font-semibold tracking-tight shadow-none [&_svg]:size-5"
const errorText = "text-sm leading-snug text-destructive dark:text-red-400"

export function AuthForm({ form, onSubmit, submit, pending, disabled, back, children, id }) {
  const { errors, isSubmitting } = form.formState
  return (
    <FormProvider {...form}>
      <form id={id} onSubmit={form.handleSubmit(onSubmit)} noValidate className="space-y-6" aria-busy={isSubmitting}>
        {children}
        {errors.root?.message && <p role="alert" className={errorText}>{errors.root.message}</p>}
        <div className="flex items-center gap-3">
          {back && <Button type="button" variant="ghost" disabled={isSubmitting} onClick={back} className="h-12 rounded-full px-2">
            <ArrowLeft /> {t("register.navigation.back")}
          </Button>}
          <Button type="submit" disabled={disabled || isSubmitting} className={cn(primaryAction, "flex-1", back && "px-3 max-[380px]:text-sm")}>
            {isSubmitting && pending ? <><Loader2 className="motion-safe:animate-spin" /> {pending}</> : <>{submit}<ArrowRight /></>}
          </Button>
        </div>
      </form>
    </FormProvider>
  )
}

export function AuthField({ name, label, type = "text", rules, action, hint, ...props }) {
  const { register, formState: { errors } } = useFormContext()
  const [visible, setVisible] = useState(false)
  const password = type === "password"
  const toggleField = name === "password_confirmation" ? "confirmation" : name
  const error = errors[name]?.message
  const messageId = name + "-message"
  return (
    <div>
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 text-sm tracking-tight">
        <Label htmlFor={name}>{label}</Label>
        {action}
      </div>
      <div className={cn("flex items-center border-b border-foreground/35 transition-colors focus-within:border-primary dark:focus-within:border-ring",
        error && "border-destructive")}>
        <Input id={name} type={password && visible ? "text" : type}
          required={!!rules?.required} aria-invalid={!!error} aria-describedby={error || hint ? messageId : undefined}
          className="h-12 min-w-0 flex-1 rounded-none border-0 px-0 text-base tracking-tight shadow-none focus-visible:ring-0 md:text-lg"
          {...register(name, rules)} {...props} />
        {password && (
          <Button variant="ghost" type="button" size="icon"
            aria-label={t((visible ? "access.hide_" : "access.show_") + toggleField)}
            aria-controls={name} onClick={() => setVisible(!visible)}
            className="size-10 shrink-0 rounded-full text-muted-foreground [&_svg]:size-[18px]">
            {visible ? <EyeOff /> : <Eye />}
          </Button>
        )}
      </div>
      {(error || hint) && <p id={messageId} role={error ? "alert" : undefined}
        className={cn("mt-1.5 text-sm text-muted-foreground", error && errorText)}>{error || hint}</p>}
    </div>
  )
}

export function EmailField({ login = false }) {
  return (
    <AuthField name="email" type="email" label={t("email.label")} autoComplete={login ? "username" : "email"}
      autoCapitalize="none" spellCheck={false} placeholder={t("access.email_example")} rules={{
        required: t("email.required"),
        pattern: { value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, message: t("email.invalid") },
      }} />
  )
}

export function NewPasswordFields({ minimum, reset = false }) {
  return (
    <>
      <AuthField name="password" type="password" autoComplete="new-password"
        label={t(reset ? "access.new_password" : "register.steps.password.label")}
        placeholder={minimum ? t("access.minimum", { length: minimum }) : undefined}
        rules={{
          required: t("password.required"),
          minLength: minimum ? { value: minimum, message: t("access.minimum", { length: minimum }) } : undefined,
        }} />
      <AuthField name="password_confirmation" type="password" autoComplete="new-password"
        label={t("register.steps.password.confirm_label")} rules={{
          required: t("register.steps.password.confirm_required"),
          validate: (value, fields) => value === fields.password || t("register.steps.password.mismatch"),
        }} />
    </>
  )
}
