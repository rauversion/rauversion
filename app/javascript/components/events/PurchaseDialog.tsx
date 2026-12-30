import * as React from "react"
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog"
import { cn } from "@/lib/utils"
import I18n from "@/stores/locales"
import PurchaseForm from "./PurchaseForm"

interface PurchaseDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  eventId: string
  ticketToken?: string
  gallery?: boolean
}

export default function PurchaseDialog({ open, onOpenChange, eventId, ticketToken, gallery }: PurchaseDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent aria-describedby={undefined} className={cn("sm:max-w-[600px]", gallery &&
        "max-h-[90dvh] w-[94vw] overflow-y-auto border-t-4 border-t-primary p-1 text-foreground sm:rounded-sm sm:p-4")}>
        <DialogTitle className="sr-only">{I18n.t("events.purchase_form.title")}</DialogTitle>
        <PurchaseForm eventId={eventId} ticketToken={ticketToken} gallery={gallery} />
      </DialogContent>
    </Dialog>
  )
}
