import React, { useState } from "react"
import { useOutletContext } from "react-router-dom"
import { ArrowUpRight, Loader2 } from "lucide-react"
import Select from "react-select"
import { get, post } from "@rails/request.js"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { STRIPE_CONNECT_COUNTRIES } from "@/components/products/shared/constants"
import { selectStyles } from "@/components/ui/selectTheme"
import { useToast } from "@/hooks/use-toast"
import { pill } from "../../gallery/styles"
import { heading, SettingsHeader, t } from "./SettingsUI"

const text = key => t("stripe." + key)
const countries = STRIPE_CONNECT_COUNTRIES.map(country => ({ value: country.iso, label: country.name }))

export default function StripeSettings() {
  const { user } = useOutletContext()
  const { toast } = useToast()
  const [selecting, setSelecting] = useState(false)
  const [country, setCountry] = useState(null)
  const [status, setStatus] = useState(null)
  const [busy, setBusy] = useState(null)

  async function request(action) {
    setBusy(action)
    try {
      const response = action === "connect"
        ? await post("/stripe_connect", { body: JSON.stringify({ country: country.value }), responseKind: "json" })
        : await get(action === "status" ? "/stripe_connect/status" : "/stripe_connect.json", { responseKind: "json" })
      const data = await response.json
      if (!response.ok || data.error) throw new Error()
      if (action === "status") setStatus(data)
      else if (data.url) window.location.assign(data.url)
      else throw new Error()
    } catch {
      toast({ description: text("error"), variant: "destructive" })
    } finally {
      setBusy(null)
    }
  }

  return (
    <>
      <SettingsHeader section="stripe" />
      {user.stripe_account_id ? (
        <div className="flex flex-wrap gap-3">
          <Button onClick={() => request("dashboard")} disabled={!!busy} className={pill}>
            {text("dashboard")}{busy === "dashboard" ? <Loader2 className="animate-spin" /> : <ArrowUpRight />}
          </Button>
          <Button variant="secondary" onClick={() => request("status")} disabled={!!busy} className={pill}>
            {busy === "status" && <Loader2 className="animate-spin" />}{text("status")}
          </Button>
        </div>
      ) : <Button onClick={() => setSelecting(true)} className={pill}>{text("connect")} <ArrowUpRight /></Button>}

      <Dialog open={selecting} onOpenChange={setSelecting}>
        <DialogContent className="w-[94%] border-0 sm:rounded-[3px]">
          <DialogHeader>
            <DialogTitle className={heading}>{text("country")}</DialogTitle>
            <DialogDescription>{text("choose")}</DialogDescription>
          </DialogHeader>
          <Select aria-label={text("country")} styles={selectStyles} placeholder={text("country")}
            options={countries} value={country} onChange={setCountry} isClearable />
          <DialogFooter className="gap-2">
            <Button variant="ghost" className={pill} disabled={!!busy} onClick={() => setSelecting(false)}>{text("cancel")}</Button>
            <Button className={pill} disabled={!!busy || !country} onClick={() => request("connect")}>
              {busy && <Loader2 className="animate-spin" />}{text("continue")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <Dialog open={!!status} onOpenChange={open => { if (!open) setStatus(null) }}>
        <DialogContent className="w-[94%] border-0 sm:rounded-[3px]" aria-describedby={undefined}>
          <DialogTitle className={heading}>{text("status")}</DialogTitle>
          <dl className="divide-y">
            {["charges_enabled", "payouts_enabled", "details_submitted"].map(key => (
              <div key={key} className="flex justify-between gap-3 py-3">
                <dt>{text(key)}</dt>
                <dd className="font-medium">{text(key === "details_submitted"
                  ? (status?.[key] ? "submitted" : "pending")
                  : (status?.[key] ? "enabled" : "disabled"))}</dd>
              </div>
            ))}
          </dl>
        </DialogContent>
      </Dialog>
    </>
  )
}
