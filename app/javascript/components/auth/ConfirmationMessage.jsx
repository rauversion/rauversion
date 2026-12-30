import React from "react"
import { Link } from "react-router-dom"
import { ArrowUpRight } from "lucide-react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import AuthPage, { BackToLogin, linkStyle, t, useAuthDestination } from "./AuthPage"
import { primaryAction } from "./AuthForm"

export default function ConfirmationMessage({ email, retry, reset = false }) {
  const { query } = useAuthDestination()
  return (
    <AuthPage variant="confirmation" title={t("access.check_email")} subtitle={
      <p role="status" className="[overflow-wrap:anywhere]">
        {t("access.link_sent")}{" "}
        <strong className="font-semibold text-foreground">{email}</strong>.{" "}
        {t(reset ? "access.reset_next" : "access.confirm_next")}
      </p>
    }>
      <Button asChild className={primaryAction}>
        <a href="https://mail.google.com" target="_blank" rel="noopener noreferrer">
          {t("access.open_mail")} <ArrowUpRight />
        </a>
      </Button>
      <p className="mt-5 text-sm text-muted-foreground">
        {t("access.not_received")}{" "}
        {retry ? (
          <button type="button" className={cn(linkStyle, "text-left")} onClick={retry}>{t("access.retry")}</button>
        ) : (
          <Link className={linkStyle} to={"/users/confirmation/new" + query} state={{ email }}>{t("access.resend")}</Link>
        )}
      </p>
      <BackToLogin />
    </AuthPage>
  )
}
